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
  // Allow filtering by user_id or program_id if provided
  const { user_id, program_id } = req.query;
  try {
    let query = `
      SELECT
        r.registration_id,
        r.user_id,
        r.program_id,
        r.registration_date,
        r.status,
        r.paid,
        r.dietary_restrictions,
        r.medical_information,
        r.emergencycontact_name,
        r.emergencycontact_phonenumber,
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
    const conditions = [];
    // add user filter only when user_id is provided, otherwise return all registrations
    if (user_id) {
      values.push(user_id);
      conditions.push(`r.user_id = $${values.length}`);
    }
    // add program / trip filter only when program_id is provided, otherwise return all registrations
    if (program_id) {
      values.push(program_id);
      conditions.push(`r.program_id = $${values.length}`);
    }
    // Build the WHERE clause only if there are conditions to apply, otherwise return all registrations with user and program details
    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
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
  const { user_id, program_id, status, paid, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber, waiver } = req.body;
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
      `INSERT INTO registrations (user_id, program_id, status, paid, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber, waiver)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING registration_id, user_id, program_id, registration_date, status, paid, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber, waiver`,
      [user_id, program_id, status || "active", paid ?? false, dietary_restrictions || null, medical_information || null, emergencycontact_name || null, emergencycontact_phonenumber || null, waiver || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create registration" });
  }
};

exports.updateRegistration = async (req, res) => {
  const { id } = req.params;
  const { user_id, program_id, status, paid, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber, waiver } = req.body;
  try {
    const result = await pool.query(
      `UPDATE registrations SET user_id=$1, program_id=$2, status=$3, paid=$4, dietary_restrictions=$5, medical_information=$6, emergencycontact_name=$7, emergencycontact_phonenumber=$8, waiver=$9
       WHERE registration_id=$10 RETURNING *`,
      [user_id, program_id, status || "active", paid ?? false, dietary_restrictions || null, medical_information || null, emergencycontact_name || null, emergencycontact_phonenumber || null, waiver || nulll, id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "Registration not found" });
    }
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
