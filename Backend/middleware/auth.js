const jwt = require("jsonwebtoken");
const pool = require("../db");

module.exports = async (req, res, next) => {
  const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);

    const { rows } = await pool.query(
      'SELECT 1 FROM token_blocklist WHERE token = $1',
      [token]
    );
    if (rows.length > 0) return res.status(401).json({ error: 'Token revoked' });

    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};
