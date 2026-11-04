const pool = require("../db");
const bcrypt = require("bcrypt");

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
  const { first_name, last_name, email, password } = req.body;
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
    return res.status(400).json({
      message: "All fields (first name, last name, email, password) are required"
    });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (first_name, last_name, email, password_hash) VALUES ($1,$2,$3,$4) RETURNING user_id, first_name, last_name, email, role, created_at",
      [first_name, last_name, email, hashedPassword]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === "23505") {
      return res.status(409).json({ message: "Email already exists" });
    }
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

  if (String(req.user.id) !== String(id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const { current_password, new_password } = req.body;
  if (!current_password?.trim() || !new_password?.trim()) {
    return res.status(400).json({ message: "Current and new password are required" });
  }
  if (new_password.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters" });
  }

  try {
    const result = await pool.query("SELECT password_hash FROM users WHERE user_id = $1", [id]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(current_password, user.password_hash))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE user_id = $2", [newHash, id]);
    res.json({ message: "Password updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to change password" });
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
