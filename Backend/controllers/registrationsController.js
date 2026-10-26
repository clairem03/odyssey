const pool = require("../db");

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
        p.description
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
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(err);
    res.status(500).json({ message: "Failed to process payment" });
  } finally {
    client.release();
  }
};

exports.updateRegistration = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query(
      "SELECT user_id FROM registrations WHERE registration_id=$1",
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
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update registration");
  }
};

exports.deleteRegistration = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query(
      "SELECT user_id FROM registrations WHERE registration_id=$1",
      [id]
    );
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Registration not found" });
    }
    if (req.user.role !== "admin" && String(existing.rows[0].user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await pool.query("DELETE FROM registrations WHERE registration_id=$1", [id]);
    res.json({ message: "Registration deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete registration");
  }
};
