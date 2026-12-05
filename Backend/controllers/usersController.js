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
  const { first_name, last_name, email, password, role = "participant" } = req.body;

  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
    return res.status(400).json({
      message: "All fields (first name, last name, email, password) are required"
    });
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

    sendEmail({
      to: result.rows[0].email,
      subject: "Welcome to Odyssey!",
      html: `<p>Hi ${result.rows[0].first_name},</p>
             <p>Your Odyssey account is ready. Browse and register for trips any time.</p>
             <p>— The Odyssey Team</p>`
    }).catch(err => console.error("Welcome email failed:", err));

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
