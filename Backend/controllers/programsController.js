const pool = require("../db");
const { sendEmail } = require("../utils/mailer");

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

async function isOwner(programId, userId) {
  const orgResult = await pool.query(
    "SELECT organization_id FROM organizations WHERE user_id = $1",
    [userId]
  );
  const myOrgId = orgResult.rows[0]?.organization_id;
  if (!myOrgId) return false;

  const programResult = await pool.query(
    "SELECT organization_id FROM programs WHERE program_id = $1",
    [programId]
  );
  return programResult.rows[0]?.organization_id === myOrgId;
}

exports.getAllPrograms = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM programs");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch programs");
  }
};

exports.getProgramById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM programs WHERE program_id = $1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch program");
  }
};

exports.createProgram = async (req, res) => {
  const { program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status,payment_link } = req.body;
  if (payment_link) {
      try {
          const url = new URL(payment_link);

          if (url.protocol !== "https:") {
              throw new Error("Invalid protocol");
          }
      } catch {
          return res.status(400).json({
              message: "Invalid payment link"
          });
      }
  }
  try {
    const orgResult = await pool.query(
      "SELECT organization_id FROM organizations WHERE user_id = $1",
      [req.user.id]
    );
    if (!orgResult.rows[0]) {
      return res.status(400).json({ message: "No organization found for this user" });
    }
    const organization_id = orgResult.rows[0].organization_id;

    const result = await pool.query(
      `INSERT INTO programs (program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status, organization_id,  payment_link)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, cost || 0, category, image_url, itinerary, packing_list, status || "open", organization_id, payment_link || null]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create program");
  }
};

exports.updateProgram = async (req, res) => {
  const { id } = req.params;

  const {
    program_name,
    description,
    max_participants,
    start_date,
    end_date,
    cost,
    category,
    image_url,
    itinerary,
    packing_list,
    status,
    payment_link,
    waiver
  } = req.body;

  try {
    // Ownership/leader authorization is enforced by orgOrLeader
    const result = await pool.query(
      `UPDATE programs SET
        program_name = $1,
        description = $2,
        max_participants = $3,
        start_date = $4,
        end_date = $5,
        cost = $6,
        category = $7,
        image_url = $8,
        itinerary = $9,
        packing_list = $10,
        status = $11,
        payment_link = $12,
        waiver = $13
       WHERE program_id = $14
       RETURNING *`,
      [
        program_name,
        description,
        max_participants,
        start_date,
        end_date,
        cost || 0,
        category,
        image_url || null,
        itinerary || null,
        packing_list || null,
        status || "open",
        payment_link || null,
        waiver || null,
        id
      ]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update program");
  }
};

exports.getLeadingPrograms = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.* FROM programs p
       JOIN program_leaders pl ON pl.program_id = p.program_id
       WHERE pl.user_id = $1`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch leading programs");
  }
};

exports.getLeaders = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT user_id
       FROM program_leaders
       WHERE program_id = $1`,
      [id]
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch leaders");
  }
};

exports.addLeader = async (req, res) => {
  const { id } = req.params;
  const { user_id } = req.body;

  if (!user_id) {
    return res.status(400).json({ message: "user_id is required" });
  }

  try {
    if (!(await isOwner(id, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const dup = await pool.query(
      `SELECT 1 FROM program_leaders WHERE program_id = $1 AND user_id = $2`,
      [id, user_id]
    );
    if (dup.rows.length > 0) {
      return res.status(409).json({ message: "User is already a trip leader for this program" });
    }

    const result = await pool.query(
      `INSERT INTO program_leaders (program_id, user_id)
       VALUES ($1, $2)
       RETURNING *`,
      [id, user_id]
    );

    // fetch user + program details for the notification email
    const infoResult = await pool.query(
      `SELECT u.email, u.first_name, p.program_name, p.start_date
       FROM users u, programs p
       WHERE u.user_id = $1 AND p.program_id = $2`,
      [user_id, id]
    );

    if (infoResult.rows.length > 0) {
      const { email, first_name, program_name, start_date } = infoResult.rows[0];
      const date = new Date(start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      sendEmail({
        to: email,
        subject: `You've been assigned as a Trip Leader — ${program_name}`,
        html: `
          <p>Hi ${first_name},</p>
          <p>You've been assigned as a <strong>Trip Leader</strong> for <strong>${program_name}</strong> (${date}).</p>
          <p>Log in to Odyssey to view and manage your trip.</p>
          <p>— The Odyssey Team</p>
        `
      }).catch(err => console.error("Leader notification email failed:", err));
    }

    res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error("ADD LEADER ERROR:", err);
    res.status(500).json({
      message: "Failed to add program leader",
      error: err.message,
      code: err.code
    });
  }
};

exports.deleteLeader = async (req, res) => {
  const { id, userId } = req.params;

  try {
    if (!(await isOwner(id, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const result = await pool.query(
      `DELETE FROM program_leaders
       WHERE program_id = $1
       AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Program leader not found"
      });
    }

    res.json({
      message: "Program leader removed",
      leader: result.rows[0]
    });

  } catch (err) {
    console.error("Error deleting program leader:", err);

    res.status(500).json({
      message: "Failed to remove program leader"
    });
  }
};

exports.getOrgPrograms = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.* FROM programs p
       JOIN organizations o ON o.organization_id = p.organization_id
       WHERE o.user_id = $1`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch programs");
  }
};

exports.deleteProgram = async (req, res) => {
  const { id } = req.params;
  try {
    if (!(await isOwner(id, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    await pool.query("DELETE FROM program_leaders WHERE program_id = $1", [id]);
    await pool.query("DELETE FROM registrations WHERE program_id = $1", [id]);
    await pool.query("DELETE FROM programs WHERE program_id = $1", [id]);
    res.json({ message: "Program deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete program");
  }
};

exports.announceToParticipants = async (req, res) => {
  const { id } = req.params;
  const { subject, message } = req.body;

  if (!subject?.trim() || !message?.trim()) {
    return res.status(400).json({ message: "Subject and message are required" });
  }

  try {
    // verify sender is a leader of this program
    const leaderCheck = await pool.query(
      "SELECT 1 FROM program_leaders WHERE program_id = $1 AND user_id = $2",
      [id, req.user.id]
    );
    if (leaderCheck.rows.length === 0) {
      return res.status(403).json({ message: "Only trip leaders can send announcements" });
    }

    

    await pool.query(
      `INSERT INTO announcements (program_id, sender_id, subject, message)
       VALUES ($1, $2, $3, $4)`,
      [id, req.user.id, subject, message]
    );

    // Fetch participants and program name for email dispatch
    const participantsResult = await pool.query(
      `SELECT u.email, u.first_name, p.program_name
       FROM registrations r
       JOIN users u ON u.user_id = r.user_id
       JOIN programs p ON p.program_id = r.program_id
       WHERE r.program_id = $1 AND r.status = 'active'`,
      [id]
    );

    if (participantsResult.rows.length === 0) {
      return res.status(200).json({ message: "No active participants to notify", sent: 0 });
    }

    const { program_name: programName } = participantsResult.rows[0];
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

    const sends = participantsResult.rows.map(({ email, first_name }) =>
      sendEmail({
        to: email,
        subject,
        html: `
          <p>Hi ${escapeHtml(first_name)},</p>
          <p>${safeMessage}</p>
          <p style="color:#888;font-size:12px;margin-top:24px;">
            This message was sent by your trip leader for <strong>${escapeHtml(programName)}</strong> via Odyssey.
          </p>
        `
      }).catch(err => console.error(`Failed to email ${email}:`, err))
    );

    await Promise.all(sends);
    res.json({ message: "Announcement sent", sent: participantsResult.rows.length });

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to send announcement");
  }
};

exports.getAllAnnouncements = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, p.program_name
       FROM announcements a
       JOIN programs p ON p.program_id = a.program_id
       WHERE EXISTS (
         SELECT 1
         FROM registrations r
         WHERE r.program_id = a.program_id
         AND r.user_id = $1
         AND r.status = 'active'
       )
       OR EXISTS (
         SELECT 1
         FROM program_leaders pl
         WHERE pl.program_id = a.program_id
         AND pl.user_id = $1
       )
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Failed to fetch announcements"
    });
  }
};

exports.markAnnouncementRead = async (req, res) => {
    const { announcementId } = req.params;

    try {
        await pool.query(
            `INSERT INTO announcement_reads
                (announcement_id, user_id)
             SELECT a.announcement_id, $2
             FROM announcements a
             WHERE a.announcement_id = $1
             AND (
                 EXISTS (
                     SELECT 1 FROM registrations r
                     WHERE r.program_id = a.program_id
                     AND r.user_id = $2
                     AND r.status = 'active'
                 )
                 OR EXISTS (
                     SELECT 1 FROM program_leaders pl
                     WHERE pl.program_id = a.program_id
                     AND pl.user_id = $2
                 )
             )
             ON CONFLICT (announcement_id, user_id)
             DO NOTHING`,
            [announcementId, req.user.id]
        );

        res.json({ message: "Announcement marked as read" });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to mark announcement as read"
        });
    }
};

exports.getUnreadAnnouncements = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT a.*, p.program_name,
                (ar.user_id IS NOT NULL) AS is_read
             FROM announcements a
             JOIN programs p
                ON p.program_id = a.program_id
             LEFT JOIN announcement_reads ar
                ON ar.announcement_id = a.announcement_id
                AND ar.user_id = $1
             WHERE EXISTS (
                 SELECT 1 FROM registrations r
                 WHERE r.program_id = a.program_id
                 AND r.user_id = $1
                 AND r.status = 'active'
             )
             OR EXISTS (
                 SELECT 1 FROM program_leaders pl
                 WHERE pl.program_id = a.program_id
                 AND pl.user_id = $1
             )
             ORDER BY a.created_at DESC`,
            [req.user.id]
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to fetch announcements"
        });
    }
};

exports.deleteAnnouncement = async (req, res) => {
    const { announcementId } = req.params;

    try {
        const result = await pool.query(
            `DELETE FROM announcements a
             USING programs p, organizations o
             WHERE a.announcement_id = $1
             AND a.program_id = p.program_id
             AND p.organization_id = o.organization_id
             AND (
                 o.user_id = $2
                 OR EXISTS (
                     SELECT 1
                     FROM program_leaders pl
                     WHERE pl.program_id = p.program_id
                     AND pl.user_id = $2
                 )
             )
             RETURNING a.announcement_id`,
            [announcementId, req.user.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Announcement not found or permission denied"
            });
        }

        res.json({
            message: "Announcement deleted successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to delete announcement"
        });
    }
};