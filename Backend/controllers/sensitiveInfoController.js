const pool = require("../db");

exports.getSensitiveInfo = async (req, res) => {
  const { id } = req.params;

  const isSelf = String(req.user.id) === String(id);
  const isAdmin = req.user.role === "admin";

  if (!isSelf && !isAdmin) {
    if (req.user.role === "organization") {
      // Org user may only read sensitive info for participants registered in their programs
      const membership = await pool.query(
        `SELECT 1 FROM registrations r
         JOIN programs p ON p.program_id = r.program_id
         JOIN organizations o ON o.organization_id = p.organization_id
         WHERE r.user_id = $1 AND o.user_id = $2
         LIMIT 1`,
        [id, req.user.id]
      );
      if (membership.rows.length === 0) {
        return res.status(403).json({ message: "Forbidden" });
      }
    } 
    
    
    else {
      const leaderCheck = await pool.query(
          `SELECT 1
           FROM registrations r
           JOIN program_leaders pl
             ON pl.program_id = r.program_id
           WHERE r.user_id = $1
             AND pl.user_id = $2
             AND r.status = 'active'
           LIMIT 1`,
          [id, req.user.id]
        );
        if (leaderCheck.rows.length === 0) {
          return res.status(403).json({ message: "Forbidden" });
        }
        else
        {
          return res.status(403).json({ message: "Forbidden" });
        } 
    }
  }

  try {
    const result = await pool.query(
      `SELECT 
          user_id,
          dietary_restrictions,
          medical_info,
          emergency_contact_name,
          emergency_contact_phone
       FROM user_sensitive_info
       WHERE user_id = $1`,
      [id]
    );

    res.json(result.rows[0] || {});

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch sensitive info");
  }
};

exports.updateSensitiveInfo = async (req, res) => {
  const { id } = req.params;

  if (String(req.user.id) !== String(id) && req.user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  const {
    dietary_restrictions,
    medical_info,
    emergency_contact_name,
    emergency_contact_phone
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO user_sensitive_info 
        (user_id, dietary_restrictions, medical_info, emergency_contact_name, emergency_contact_phone)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE
       SET dietary_restrictions = EXCLUDED.dietary_restrictions,
           medical_info = EXCLUDED.medical_info,
           emergency_contact_name = EXCLUDED.emergency_contact_name,
           emergency_contact_phone = EXCLUDED.emergency_contact_phone,
           updated_at = NOW()
       RETURNING user_id, dietary_restrictions, medical_info, emergency_contact_name, emergency_contact_phone`,
      [
        id,
        dietary_restrictions,
        medical_info,
        emergency_contact_name,
        emergency_contact_phone
      ]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update sensitive info");
  }
};
