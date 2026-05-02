const pool = require("../db");

exports.getAllRegistrations = async (req, res) => {
  const { user_id, program_id } = req.query;
  try {
    let query = "SELECT * FROM registrations";
    let values = [];
    let conditions = [];

    if (user_id) {
      values.push(user_id);
      conditions.push(`user_id = $${values.length}`);
    }
    if (program_id) {
      values.push(program_id);
      conditions.push(`program_id = $${values.length}`);
    }
    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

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
        r.registration_id ,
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
        s.dietary_restrictions,
        s.medical_information,
        s.emergency_contact_name,
        s.emergency_contact_phone
      FROM registrations r
      JOIN users u ON u.user_id = r.user_id
      JOIN programs p ON p.program_id = r.program_id
      LEFT JOIN user_sensitive_info s ON s.user_id = r.user_id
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
  const { user_id, program_id, status } = req.body;
  if (!user_id || !program_id) {
    return res.status(400).json({ message: "user_id and program_id are required" });
  }
  try {
    const existing = await pool.query(
      "SELECT * FROM registrations WHERE user_id = $1 AND program_id = $2",
      [user_id, program_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: "User is already registered for this program" });
    }
    const result = await pool.query(
      `INSERT INTO registrations (user_id, program_id, status)
       VALUES ($1, $2, $3)
       RETURNING registration_id, user_id, program_id, registration_date, status`,
      [user_id, program_id, status || "active"]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create registration" });
  }
};

exports.updateRegistration = async (req, res) => {
  const { id } = req.params;
  const { user_id, program_id, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE registrations SET user_id=$1, program_id=$2, status=$3
       WHERE registration_id=$4 RETURNING *`,
      [user_id, program_id, status, id]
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
    await pool.query("DELETE FROM registrations WHERE registration_id=$1", [id]);
    res.json({ message: "Registration deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete registration");
  }
};
