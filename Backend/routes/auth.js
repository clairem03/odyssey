const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
// const { Pool } = require('pg');
const pool = require('../db');
const router = express.Router();
// const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const signToken = (user) =>
  jwt.sign({ id: user.user_id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });

// Register
router.post('/register', async (req, res) => {
  const { first_name, last_name, email, password } = req.body;
  try {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      'INSERT INTO users (first_name, last_name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING user_id, email',
      [first_name, last_name, email, hash]
    );
    const token = signToken(rows[0]);
    // FUTURE FIX - at the moment we're using HTTP instead of HTTPS so the JWT is plain text
    // In production we will look to use HTTPS
    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'strict' });
    res.json({ user: rows[0] });
  } catch (err) {
    console.log(err.message);
    res.status(400).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid credentials' });
    const token = signToken(user);
    // FUTURE FIX - at the moment we're using HTTP instead of HTTPS so the JWT is plain text
    // In production we will look to use HTTPS
    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'strict' });
    res.json({ user: { id: user.user_id, email: user.email, role: user.role} });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});
// Logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

module.exports = router;

