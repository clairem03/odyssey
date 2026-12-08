const pool = require("../db");
const bcrypt = require("bcrypt");
const { sendEmail } = require("../utils/mailer");

exports.getAllUsers = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch users");
  }
};

exports.getAllUsers = async (req, res) => {
  const { role } = req.query;
  try {
    let result;
    if (role) {
      result = await pool.query("SELECT user_id, first_name, last_name, email, role, created_at FROM users WHERE role = $1", [role]);
    } else {
      result = await pool.query("SELECT user_id, first_name, last_name, email, role, created_at FROM users");
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch users");
  }
};

exports.getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT user_id, first_name, last_name, email, role, created_at FROM users WHERE user_id = $1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch user");
  }
};

exports.createUser = async (req, res) => {
  const { first_name, last_name, email, role = "participant" } = req.body;
  let password = req.body.password;

  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
    return res.status(400).json({
      message: "All fields (first name, last name, email, password) are required"
    });
  }

  const crypto = require("crypto");

  function generatePassword() {
    return crypto.randomBytes(6).toString("base64url");
  }

  if (role === "organization") {
    password = generatePassword();
  }

  const userRole = role?.trim() || "participant";

  if (!["participant", "organization", "admin"].includes(userRole)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  // Only admins can create accounts with elevated permissions
  if (userRole !== "participant" && req.user?.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING user_id, first_name, last_name, email, role, created_at`,
      [first_name, last_name, email, hashedPassword, userRole]
    );

    res.status(201).json(result.rows[0]);

    if (result.rows[0].role === "organization") {
      sendEmail({
        to: result.rows[0].email,
        subject: "Welcome to Odyssey - Organization Account",
        html: `
          <p>Hi ${result.rows[0].first_name},</p>

          <p>Your Odyssey organization account is ready.
          You can now create trips, manage registrations,
          and assign trip leaders.</p>

          <p>Your login credentials are:</p>

          <p>
            <strong>Email:</strong> ${result.rows[0].email}<br>
            <strong>Temporary password:</strong> ${password}
          </p>

          <p>Please change your temporary password in your
          account settings after logging in.</p>

          <p>— The Odyssey Team</p>
        `
      }).catch(err => console.error("Organization welcome email failed:", err));

    } else {
      sendEmail({
        to: result.rows[0].email,
        subject: "Welcome to Odyssey!",
        html: `
          <p>Hi ${result.rows[0].first_name},</p>
          <p>Your Odyssey account is ready. Browse and register
          for trips any time.</p>
          <p>— The Odyssey Team</p>
        `
      }).catch(err => console.error("Welcome email failed:", err));
    }

  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ message: "Email already exists" });
    }

    console.error(err);
    res.status(500).send("Failed to create user");
  }
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;

  if(String(req.user.id) !== String(id)) {
    return res.status(403).json({ message: "Forbidden"});
  }

  const { first_name, last_name, email } = req.body;
  try {
    const result = await pool.query(
      "UPDATE users SET first_name=$1, last_name=$2, email=$3 WHERE user_id=$4 RETURNING user_id, first_name, last_name, email, role, created_at",
      [first_name, last_name, email, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update user");
  }
};

exports.changePassword = async (req, res) => {
  const { id } = req.params;
  const { current_password, new_password } = req.body;

  if (String(req.user.id) !== String(id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  if (!current_password || !new_password) {
    return res.status(400).json({
      message: "Current password and new password are required"
    });
  }

  if (typeof current_password !== "string" ||
      typeof new_password !== "string" ||
      new_password.length < 8 ||
      Buffer.byteLength(new_password, "utf8") > 72) {
    return res.status(400).json({
      message: "New password must be at least 8 characters and no more than 72 bytes"
    });
  }

  try {
    const result = await pool.query(
      "SELECT password_hash FROM users WHERE user_id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const validPassword = await bcrypt.compare(
      current_password,
      result.rows[0].password_hash
    );

    if (!validPassword) {
      return res.status(400).json({
        message: "Current password is incorrect"
      });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    await pool.query(
      "UPDATE users SET password_hash = $1 WHERE user_id = $2",
      [hashedPassword, id]
    );

    res.status(200).json({
      message: "Password changed successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Failed to change password"
    });
  }
};

exports.deleteUser = async (req, res) => {
  const { id } = req.params;

  if(String(req.user.id) !== String(id)) {
    return res.status(403).json({ message: "Forbidden"});
  }

  try {
    await pool.query("DELETE FROM users WHERE user_id = $1", [id]);
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete user");
  }
};
