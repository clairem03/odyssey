const pool = require("../db");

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
  const { program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status } = req.body;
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
      `INSERT INTO programs (program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status, organization_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, cost || 0, category, image_url, itinerary, packing_list, status || "open", organization_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create program");
  }
};

exports.updateProgram = async (req, res) => {
  const { id } = req.params;
  const { program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status } = req.body;
  try {
    if (!(await isOwner(id, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const result = await pool.query(
      `UPDATE programs SET program_name=$1, description=$2, max_participants=$3, start_date=$4, end_date=$5, cost=$6, category=$7, image_url=$8, itinerary=$9, packing_list=$10, status=$11
       WHERE program_id=$12 RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, cost || 0, category, image_url || null, itinerary || null, packing_list || null, status || "open", id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update program");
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

  console.log("program_id:", id);
  console.log("user_id:", user_id);

  if (!user_id) {
    return res.status(400).json({
      message: "user_id is required"
    });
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
    await pool.query("DELETE FROM programs WHERE program_id = $1", [id]);
    res.json({ message: "Program deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete program");
  }
};
