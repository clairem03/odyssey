const pool = require("../db");

exports.getSensitiveInfo = async (req, res) => {
  const { id } = req.params;
  if (String(req.user.id) !== String(id) && req.user.role !== "admin") {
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
  const { dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO user_sensitive_info (user_id, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE
         SET dietary_restrictions = EXCLUDED.dietary_restrictions,
             medical_information = EXCLUDED.medical_information,
             emergencycontact_name = EXCLUDED.emergencycontact_name,
             emergencycontact_phonenumber = EXCLUDED.emergencycontact_phonenumber
       RETURNING user_id, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber`,
      [id, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update sensitive info");
  }
};
