const pool = require("../db");

exports.getAllRegistrations = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM registrations");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch registrations");
  }
};

exports.getFullRegistrations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        registrations.registration_id,
        registrations.user_id,
        registrations.program_id,
        registrations.registration_date,
        registrations.status,
        users.first_name,
        users.last_name,
        users.email,
        programs.program_name,
        programs.description
      FROM registrations
      JOIN users ON users.user_id = registrations.user_id
      JOIN programs ON programs.program_id = registrations.program_id
      ORDER BY registrations.registration_id
    `);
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
