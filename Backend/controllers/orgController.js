const pool = require("../db");
const { sendEmail } = require("../utils/mailer");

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
      "SELECT user_id, is_verified FROM organizations WHERE organization_id = $1",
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

    // Verification approval email — fire and forget
    if (!existing.rows[0].is_verified && is_verified) {
      pool.query(
        `SELECT u.email, u.first_name, o.name
         FROM users u
         JOIN organizations o ON o.user_id = u.user_id
         WHERE o.organization_id = $1`,
        [id]
      ).then(({ rows }) => {
        if (!rows[0]) return;
        const { email: userEmail, first_name, name: orgName } = rows[0];
        return sendEmail({
          to: userEmail,
          subject: `Your Organization Has Been Verified — ${orgName}`,
          html: `<p>Hi ${first_name},</p>
                 <p><strong>${orgName}</strong> has been verified by an Odyssey admin. You can now create and manage programs.</p>
                 <p>— The Odyssey Team</p>`
        });
      }).catch(err => console.error("Org verification email failed:", err));
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update organization");
  }
};

exports.deleteOrganization = async (req, res) => {
  const { id } = req.params;
  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // 1. Check permissions
    if (!["admin", "organization"].includes(req.user.role)) {
      await client.query("ROLLBACK");
      return res.status(403).json({ message: "Forbidden" });
    }

    // 2. Retrieve organization and user information
    const existing = await client.query(
      `SELECT o.user_id, o.name, u.email, u.first_name
       FROM organizations o
       JOIN users u ON o.user_id = u.user_id
       WHERE o.organization_id = $1
       FOR UPDATE`,
      [id]
    );

    if (!existing.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        message: "Organization not found"
      });
    }

    const organization = existing.rows[0];
    const userId = organization.user_id;

    // 3. Verify organization ownership
    if (req.user.role === "organization") {
      if (String(userId) !== String(req.user.id)) {
        await client.query("ROLLBACK");
        return res.status(403).json({ message: "Forbidden" });
      }
    }

    // 4. Delete organization
    await client.query(
      "DELETE FROM organizations WHERE organization_id = $1",
      [id]
    );

    // 5. Delete associated user account
    const deletedUser = await client.query(
      `DELETE FROM users
       WHERE user_id = $1 AND role = 'organization'
       RETURNING user_id`,
      [userId]
    );

    if (deletedUser.rowCount === 0) {
      throw new Error("Associated organization account not found");
    }

    // 6. Commit both deletions
    await client.query("COMMIT");

    // 7. Send deletion confirmation email
    sendEmail({
      to: organization.email,
      subject: "Odyssey - Organization Account Deleted",
      html: `
        <p>Hi ${organization.first_name},</p>

        <p>Your organization, <strong>${organization.name}</strong>,
        and its associated Odyssey user account have been
        successfully deleted.</p>

        <p>You will no longer be able to log in or manage
        trips using this account.</p>

        <p>If you believe this deletion was made in error,
        please contact the Odyssey support team.</p>

        <p>Thank you for using Odyssey.</p>

        <p>— The Odyssey Team</p>
      `
    }).catch(err => console.error("Deletion email failed:", err));

    res.json({
      message: "Organization and associated user account deleted"
    });

  } catch (err) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error(err);

    res.status(500).json({
      message: "Failed to delete organization and user account"
    });

  } finally {
    if (client) {
      client.release();
    }
  }
};

const ownsOrg = async (userId, orgId) => {
  const result = await pool.query(
    "SELECT 1 FROM organizations WHERE organization_id = $1 AND user_id = $2",
    [orgId, userId]
  );
  return result.rows.length > 0;
};

