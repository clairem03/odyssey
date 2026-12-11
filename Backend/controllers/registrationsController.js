const pool = require("../db");
const { sendEmail } = require("../utils/mailer");

exports.getAllRegistrations = async (req, res) => {
  const { user_id, program_id } = req.query;
  try {
    let query = "SELECT * FROM registrations";
    const values = [];
    const conditions = [];

    if (user_id) {
      values.push(user_id);
      conditions.push(`user_id = $${values.length}`);
    }
    if (program_id) {
      values.push(program_id);
      conditions.push(`program_id = $${values.length}`);
    }
    if (conditions.length > 0) query += " WHERE " + conditions.join(" AND ");

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch registrations");
  }
};

exports.getFullRegistrations = async (req, res) => {
  const { user_id } = req.query;
  try {
    let query = `
      SELECT
        r.registration_id,
        r.user_id,
        r.program_id,
        r.registration_date,
        r.status,
        r.paid,
        r.waiver,
        u.first_name,
        u.last_name,
        u.email,
        p.program_name,
        p.description,
        p.payment_link
      FROM registrations r
      JOIN users u ON u.user_id = r.user_id
      JOIN programs p ON p.program_id = r.program_id
    `;

    const values = [];
    if (user_id) {
      values.push(user_id);
      query += ` WHERE r.user_id = $1`;
    }
    query += " ORDER BY r.registration_id";

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error("Failed to fetch full registrations:", err);
    res.status(500).send("Failed to fetch full registrations");
  }
};

exports.getRegistrationById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM registrations WHERE registration_id=$1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch registration");
  }
};

exports.createRegistration = async (req, res) => {
  const { program_id, waiver } = req.body;
  if (!program_id) {
    return res.status(400).json({ message: "program_id is required" });
  }
  if (waiver !== true) {
    return res.status(400).json({ message: "You must agree to the waiver to register" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the program row so concurrent registrations for the same program serialize here
    const prog = await client.query(
      "SELECT max_participants FROM programs WHERE program_id = $1 FOR UPDATE",
      [program_id]
    );
    if (!prog.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Program not found" });
    }

    const countRes = await client.query(
      "SELECT COUNT(*) FROM registrations WHERE program_id = $1 AND status = 'active'",
      [program_id]
    );
    if (parseInt(countRes.rows[0].count) >= prog.rows[0].max_participants) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Trip is at capacity" });
    }

    const dup = await client.query(
      "SELECT 1 FROM registrations WHERE user_id = $1 AND program_id = $2",
      [req.user.id, program_id]
    );
    if (dup.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "User is already registered for this program" });
    }

    // waiver records *when* the user agreed; registrations.waiver is just checked for
    // truthiness elsewhere (e.g. organization_profile.js's "forms pending" count).
    const result = await client.query(
      `INSERT INTO registrations (user_id, program_id, status, waiver)
       VALUES ($1, $2, $3, $4)
       RETURNING registration_id, user_id, program_id, registration_date, status, waiver`,
      [req.user.id, program_id, "active", new Date().toISOString()]
    );
    await client.query("COMMIT");
    res.status(201).json(result.rows[0]);

    // Post-commit emails — fire and forget
    const newCount = parseInt(countRes.rows[0].count) + 1;
    const maxParticipants = prog.rows[0].max_participants;

    pool.query(
      `SELECT u.email, u.first_name, u.last_name,
              p.program_name, p.start_date, p.end_date, p.cost,
              o.email AS org_email
       FROM users u
       JOIN programs p ON p.program_id = $2
       JOIN organizations o ON o.organization_id = p.organization_id
       WHERE u.user_id = $1`,
      [req.user.id, program_id]
    ).then(({ rows }) => {
      if (!rows[0]) return;
      const { email, first_name, last_name, program_name, start_date, end_date, cost, org_email } = rows[0];
      const fmt = d => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

      sendEmail({
        to: email,
        subject: `Registration Confirmed — ${program_name}`,
        html: `<p>Hi ${first_name},</p>
               <p>You're registered for <strong>${program_name}</strong>.</p>
               <p><strong>Dates:</strong> ${fmt(start_date)} – ${fmt(end_date)}</p>
               <p><strong>Cost:</strong> $${Number(cost).toFixed(2)}</p>
               <p>Log in to Odyssey to view your trip details.</p>
               <p>— The Odyssey Team</p>`
      }).catch(err => console.error("Registration confirmation email failed:", err));

      if (org_email) {
        sendEmail({
          to: org_email,
          subject: `New Registration — ${program_name}`,
          html: `<p>A new participant has registered for <strong>${program_name}</strong>.</p>
                 <p><strong>Participant:</strong> ${first_name} ${last_name}</p>
                 <p>Log in to Odyssey to view the roster.</p>
                 <p>— Odyssey</p>`
        }).catch(err => console.error("Org new-registration alert failed:", err));

        if (newCount >= maxParticipants) {
          sendEmail({
            to: org_email,
            subject: `Trip Full — ${program_name}`,
            html: `<p><strong>${program_name}</strong> has reached its maximum capacity of ${maxParticipants} participants.</p>
                   <p>— Odyssey</p>`
          }).catch(err => console.error("Trip full email failed:", err));
        }
      }
    }).catch(err => console.error("Post-registration email query failed:", err));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    if (err.code === "23505") {
      return res.status(409).json({ message: "User is already registered for this program" });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to create registration" });
  } finally {
    client.release();
  }
};


// SKELETON: no real payment, just marks the caller's own unpaid registration as paid.
// ponytail: swap the UPDATE for a payment-provider call (e.g. Stripe) when the backend is chosen.
// Body: { registration_ids: [1, 2, ...] }. All-or-nothing: if any id is missing, not the caller's, or already paid, nothing is updated.
exports.payRegistrations = async (req, res) => {
  const ids = req.body.registration_ids;
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every(Number.isInteger)) {
    return res.status(400).json({ message: "registration_ids must be a non-empty array of integers" });
  }
  const unique = [...new Set(ids)];
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE registrations SET paid = true
       WHERE registration_id = ANY($1::int[]) AND user_id = $2 AND paid IS NOT TRUE
       RETURNING registration_id`,
      [unique, req.user.id]
    );
    if (result.rowCount !== unique.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Some registrations were not found, not yours, or already paid. Nothing was paid." });
    }
    await client.query("COMMIT");
    res.json({ paid: result.rows.map((r) => r.registration_id) });

    // Receipt email — fire and forget
    pool.query(
      `SELECT u.email, u.first_name, p.program_name, p.cost, p.start_date
       FROM registrations r
       JOIN users u ON u.user_id = r.user_id
       JOIN programs p ON p.program_id = r.program_id
       WHERE r.registration_id = ANY($1::int[])`,
      [unique]
    ).then(({ rows }) => {
      if (!rows.length) return;
      const { email, first_name } = rows[0];
      const total = rows.reduce((sum, r) => sum + Number(r.cost), 0);
      const fmt = d => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      const lines = rows.map(r => `<li>${r.program_name} (${fmt(r.start_date)}) — $${Number(r.cost).toFixed(2)}</li>`).join("");
      sendEmail({
        to: email,
        subject: "Payment Receipt — Odyssey",
        html: `<p>Hi ${first_name},</p>
               <p>Your payment has been processed. Here's your receipt:</p>
               <ul>${lines}</ul>
               <p><strong>Total: $${total.toFixed(2)}</strong></p>
               <p>— The Odyssey Team</p>`
      }).catch(err => console.error("Payment receipt email failed:", err));
    }).catch(err => console.error("Receipt email query failed:", err));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(err);
    res.status(500).json({ message: "Failed to process payment" });
  } finally {
    client.release();
  }
};

async function isOwner(programId, userId) {
  const result = await pool.query(
    `SELECT 1
     FROM programs p
     JOIN organizations o
       ON p.organization_id = o.organization_id
     WHERE p.program_id = $1
       AND o.user_id = $2`,
    [programId, userId]
  );

  return result.rowCount > 0;
}
exports.markPaid = async (req, res) => {
  const { id } = req.params;
  const { paid } = req.body;

  if (typeof paid !== "boolean") {
    return res.status(400).json({
      message: "paid must be true or false"
    });
  }

  try {
    // Find the program associated with the registration
    const registration = await pool.query(
      `SELECT program_id FROM registrations
       WHERE registration_id = $1`,
      [id]
    );

    if (registration.rowCount === 0) {
      return res.status(404).json({
        message: "Registration not found"
      });
    }

    const programId = registration.rows[0].program_id;

    // Verify organization owns the program
    if (!(await isOwner(programId, req.user.id))) {
      return res.status(403).json({
        message: "Forbidden"
      });
    }

    // Update payment status
    const result = await pool.query(
      `UPDATE registrations
       SET paid = $1
       WHERE registration_id = $2
       RETURNING *`,
      [paid, id]
    );

    res.status(200).json(result.rows[0]);

  } catch (err) {
    console.error("PAYMENT UPDATE ERROR:", err);
    res.status(500).json({
      message: "Failed to update payment status"
    });
  }
};

exports.updateRegistration = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query(
      "SELECT user_id, status AS old_status FROM registrations WHERE registration_id=$1",
      [id]
    );
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Registration not found" });
    }
    if (req.user.role !== "admin" && String(existing.rows[0].user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { status } = req.body;
    const result = await pool.query(
      `UPDATE registrations SET status=$1 WHERE registration_id=$2 RETURNING *`,
      [status, id]
    );
    res.json(result.rows[0]);

    // Waitlist promotion email — fire and forget
    if (existing.rows[0].old_status === "waitlisted" && status === "active") {
      pool.query(
        `SELECT u.email, u.first_name, p.program_name, p.start_date
         FROM registrations r
         JOIN users u ON u.user_id = r.user_id
         JOIN programs p ON p.program_id = r.program_id
         WHERE r.registration_id = $1`,
        [id]
      ).then(({ rows }) => {
        if (!rows[0]) return;
        const { email, first_name, program_name, start_date } = rows[0];
        const date = new Date(start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        return sendEmail({
          to: email,
          subject: `You're In! — ${program_name}`,
          html: `<p>Hi ${first_name},</p>
                 <p>Great news! A spot has opened up and you've been confirmed for <strong>${program_name}</strong> (${date}).</p>
                 <p>Log in to Odyssey to view your trip details.</p>
                 <p>— The Odyssey Team</p>`
        });
      }).catch(err => console.error("Waitlist promotion email failed:", err));
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update registration");
  }
};

exports.deleteRegistration = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query(
      `SELECT r.user_id, u.email, u.first_name, p.program_name, p.start_date
       FROM registrations r
       JOIN users u ON u.user_id = r.user_id
       JOIN programs p ON p.program_id = r.program_id
       WHERE r.registration_id = $1`,
      [id]
    );
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Registration not found" });
    }
    if (req.user.role !== "admin" && req.user.role!== "organization" && String(existing.rows[0].user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await pool.query("DELETE FROM registrations WHERE registration_id=$1", [id]);
    res.json({ message: "Registration deleted" });

    // Cancellation confirmation — fire and forget
    const { email, first_name, program_name, start_date } = existing.rows[0];
    const date = new Date(start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    sendEmail({
      to: email,
      subject: `Registration Cancelled — ${program_name}`,
      html: `<p>Hi ${first_name},</p>
             <p>Your registration for <strong>${program_name}</strong> (${date}) has been cancelled.</p>
             <p>If this was a mistake, log in to Odyssey to re-register.</p>
             <p>— The Odyssey Team</p>`
    }).catch(err => console.error("Cancellation email failed:", err));
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete registration");
  }
};
