const pool = require("../db");

exports.createOrganization = async (req, res) => {
  const { name, description, contact_email, contact_phone } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ message: "Organization name is required" });
  }
  try {
    const result = await pool.query(
      `INSERT INTO organizations (name, description, contact_email, contact_phone)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description, contact_email, contact_phone]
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
  const { name, description, contact_email, contact_phone } = req.body;
  try {
    const result = await pool.query(
      `UPDATE organizations
       SET name = $1, description = $2, contact_email = $3, contact_phone = $4
       WHERE organization_id = $5 RETURNING *`,
      [name, description, contact_email, contact_phone, id]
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
