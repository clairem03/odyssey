const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const router = express.Router();

const signToken = (user, organization_id = null) =>
  jwt.sign({ id: user.user_id, email: user.email, role: user.role, organization_id }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });

// Register
router.post('/register', async (req, res) => {
  const { first_name, last_name, email, password } = req.body;

  // basic validation
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, email, role`,
      [first_name, last_name, email, hash]
    );

    const user = rows[0];
    const token = signToken(user);
    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'strict' });

    // Match the shape returned by /login so the frontend can treat both flows the same:
    //   { user: { id, email, role } }
    res.json({
      user: {
        id:    user.user_id,
        email: user.email,
        role:  user.role
      }
    });
  } catch (err) {
    console.log(err.message);

    // Friendly message for duplicate email (Postgres unique-constraint violation)
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    res.status(400).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    let organization_id = null;
    if (user.role === 'organization') {
      const orgResult = await pool.query(
        'SELECT organization_id FROM organizations WHERE user_id = $1',
        [user.user_id]
      );
      organization_id = orgResult.rows[0]?.organization_id ?? null;
    }

    const token = signToken(user, organization_id);
    pool.query('DELETE FROM token_blocklist WHERE expires_at < NOW()');
    // FUTURE FIX - at the moment we're using HTTP instead of HTTPS so the JWT is plain text
    // In production we will look to use HTTPS
    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'strict' });
    res.json({ user: { id: user.user_id, email: user.email, role: user.role, organization_id } });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  const token = req.cookies.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      await pool.query(
        'INSERT INTO token_blocklist (token, expires_at) VALUES ($1, to_timestamp($2)) ON CONFLICT DO NOTHING',
        [token, decoded.exp]
      );
    } catch {
      // token already invalid, nothing to blocklist
    }
  }
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

module.exports = router;