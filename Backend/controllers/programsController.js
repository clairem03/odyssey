const pool = require("../db");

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
  const { program_name, description, max_participants, start_date, end_date } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO programs (program_name, description, max_participants, start_date, end_date)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [program_name, description, max_participants, start_date, end_date]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create program");
  }
};

exports.updateProgram = async (req, res) => {
  const { id } = req.params;
  const { program_name, description, max_participants, start_date, end_date } = req.body;
  try {
    const result = await pool.query(
      `UPDATE programs SET program_name=$1, description=$2, max_participants=$3, start_date=$4, end_date=$5
       WHERE program_id=$6 RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update program");
  }
};

exports.deleteProgram = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM programs WHERE program_id = $1", [id]);
    res.json({ message: "Program deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete program");
  }
};
