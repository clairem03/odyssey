const pool = require("../db");

exports.getSensitiveInfo = async (req, res) => {
  const { id } = req.params;
  if (
      String(req.user.id) !== String(id) &&
      req.user.role !== "admin" &&
      req.user.role !== "organization"
  ) {
      return res.status(403).json({ message: "Forbidden" });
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
