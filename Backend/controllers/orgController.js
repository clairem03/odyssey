const pool = require("../db");

exports.getAllOrganizations = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM organizations ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch organizations");
  }
};

exports.createOrganization = async (req, res) => { // Adjust this to put / reput all the current info of the org table
  const {contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active} = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ message: "Organization name is required" });
  }
  try {
    const result = await pool.query( // USER_ID come from an email input on frontend and it will be used to select the user_id from users table
      `INSERT INTO organizations (user_id, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active)
     VALUES ((SELECT user_id FROM users WHERE email = $1), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *`,
      [contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create organization");
  }
};
exports.getMyOrganization = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM organizations WHERE user_id = $1",
      [req.user.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "Organization not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch organization");
  }
};

exports.getOrganizationById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM organizations WHERE organization_id = $1",
      [id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "Organization not found" });
    }
    if (req.user.role === "organization" && String(result.rows[0].user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch organization");
  }
};

exports.updateOrganization = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query(
      "SELECT user_id FROM organizations WHERE organization_id = $1",
      [id]
    );
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Organization not found" });
    }

    if (req.user.role === "organization") {
      if (String(existing.rows[0].user_id) !== String(req.user.id)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      // Orgs cannot change is_verified or user_id
      const { name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_active } = req.body;
      const result = await pool.query(
        `UPDATE organizations
         SET name=$1, description=$2, organization_type=$3, founded_date=$4, email=$5,
             phone=$6, website=$7, address=$8, city=$9, state=$10, zip_code=$11,
             country=$12, is_active=$13
         WHERE organization_id=$14 RETURNING *`,
        [name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_active, id]
      );
      return res.json(result.rows[0]);
    }

    // Admin path — can update all fields including is_verified and user_id
    const { contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active } = req.body;
    const result = await pool.query(
      `UPDATE organizations
       SET user_id=(SELECT user_id FROM users WHERE email=$1),
           name=$2, description=$3, organization_type=$4, founded_date=$5, email=$6,
           phone=$7, website=$8, address=$9, city=$10, state=$11, zip_code=$12,
           country=$13, is_verified=$14, is_active=$15
       WHERE organization_id=$16 RETURNING *`,
      [contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update organization");
  }
};

exports.deleteOrganization = async (req, res) => {
  const { id } = req.params;
  try {
    if (req.user.role === "organization") {
      const existing = await pool.query(
        "SELECT user_id FROM organizations WHERE organization_id = $1",
        [id]
      );
      if (!existing.rows[0]) {
        return res.status(404).json({ message: "Organization not found" });
      }
      if (String(existing.rows[0].user_id) !== String(req.user.id)) {
        return res.status(403).json({ message: "Forbidden" });
      }
    }

    const result = await pool.query(
      "DELETE FROM organizations WHERE organization_id = $1 RETURNING organization_id",
      [id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "Organization not found" });
    }
    res.json({ message: "Organization deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete organization");
  }
};

const ownsOrg = async (userId, orgId) => {
  const result = await pool.query(
    "SELECT 1 FROM organizations WHERE organization_id = $1 AND user_id = $2",
    [orgId, userId]
  );
  return result.rows.length > 0;
};

exports.getLeaderPool = async (req, res) => {
  const { id } = req.params;
  try {
    if (req.user.role === "organization" && !(await ownsOrg(req.user.id, id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const result = await pool.query(
      `SELECT u.user_id, u.first_name, u.last_name, u.email, olp.added_at
       FROM org_leader_pool olp
       JOIN users u ON u.user_id = olp.user_id
       WHERE olp.organization_id = $1
       ORDER BY olp.added_at DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch leader pool");
  }
};

exports.addToLeaderPool = async (req, res) => {
  const { id } = req.params;
  const { email } = req.body;

  if (!email?.trim()) {
    return res.status(400).json({ message: "email is required" });
  }

  try {
    if (req.user.role === "organization" && !(await ownsOrg(req.user.id, id))) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const userResult = await pool.query(
      "SELECT user_id, first_name, last_name, email FROM users WHERE email = $1",
      [email.trim()]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "No user found with that email" });
    }

    const user = userResult.rows[0];

    const insertResult = await pool.query(
      `INSERT INTO org_leader_pool (organization_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (organization_id, user_id) DO NOTHING
       RETURNING *`,
      [id, user.user_id]
    );

    if (insertResult.rows.length === 0) {
      return res.status(409).json({ message: "User is already in the leader pool" });
    }

    res.status(201).json({ ...insertResult.rows[0], ...user });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to add to leader pool");
  }
};

exports.removeFromLeaderPool = async (req, res) => {
  const { id, userId } = req.params;
  try {
    if (req.user.role === "organization" && !(await ownsOrg(req.user.id, id))) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const result = await pool.query(
      `DELETE FROM org_leader_pool
       WHERE organization_id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found in leader pool" });
    }

    res.json({ message: "Removed from leader pool" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to remove from leader pool");
  }
};
