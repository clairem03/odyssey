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
      result = await pool.query("SELECT * FROM users WHERE role = $1", [role]);
    } else {
      result = await pool.query("SELECT * FROM users");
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
    const result = await pool.query("SELECT * FROM users WHERE user_id = $1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch user");
  }
};

exports.createUser = async (req, res) => {
  const { first_name, last_name, email, password, role } = req.body;
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
    return res.status(400).json({
      message: "All fields (first name, last name, email, password) are required"
    });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (first_name, last_name, email, role, password_hash) VALUES ($1,$2,$3,$4,$5) RETURNING user_id, first_name, last_name, email, role, created_at",
      [first_name, last_name, email, role || "participant", hashedPassword]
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
  //only the owner can update their profile, admins can update any profile
  //Admin user-manegement can be added separately if needed, but for now we will keep it simple and only allow users to update their own profile
  if(String(req.user.id) !== String(id)) {
    return res.status(403).json({ message: "Forbidden"});
  }

  const { first_name, last_name, email, role } = req.body;

  if (!first_name?.trim() || !last_name?.trim() || !email?.trim()) {
    return res.status(400).json({
      message: "First name, last name and email are required"
    });
  }
  
  try {
    const result = await pool.query(
      "UPDATE users SET first_name=$1, last_name=$2, email=$3, role=$4 WHERE user_id=$5 RETURNING *",
      [first_name, last_name, email, role, id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === "23505") {
      return res.status(409).json({ message: "Email already exists" });
    }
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
