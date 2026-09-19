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
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch organization");
  }
};

exports.updateOrganization = async (req, res) => {
  const { id } = req.params;
  const {contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active} = req.body;
  try {
    const result = await pool.query( // Adjust this to put / reput all the current info of the org table
      `UPDATE organizations 
       SET
        user_id = (SELECT user_id FROM users WHERE email = $1),
        name = $2, 
        description = $3,
        organization_type = $4,
        founded_date = $5, 
        email = $6,
        phone = $7, 
        website = $8,
        address = $9, 
        city = $10,
        state = $11,
        zip_code = $12,
        country = $13,
        is_verified = $14, 
        is_active = $15
       WHERE organization_id = $16 RETURNING *`,
     [contact_email, name, description, organization_type, founded_date, email, phone, website, address, city, state, zip_code, country, is_verified, is_active, id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "Organization not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update organization");
  }
};

exports.deleteOrganization = async (req, res) => {
  const { id } = req.params;
  try {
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
