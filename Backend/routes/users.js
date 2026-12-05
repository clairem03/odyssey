const express = require("express");
const router = express.Router();
const userController = require("../controllers/usersController");
const authMiddleware = require("../middleware/auth");
const pool = require("../db");

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT first_name, last_name FROM users WHERE user_id = $1",
      [req.user.id]
    );
    res.json({ user: { ...req.user, ...rows[0] } });
  } catch {
    res.json({ user: req.user });
  }
});
router.get("/search", authMiddleware, async (req, res) => {
  const { q } = req.query;
  if (!q?.trim()) return res.json([]);
  try {
    const term = `%${q.trim()}%`;
    const { rows } = await pool.query(
      `SELECT user_id, first_name, last_name, email
       FROM users
       WHERE email ILIKE $1
          OR first_name ILIKE $1
          OR last_name ILIKE $1
       LIMIT 10`,
      [term]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Search failed");
  }
});

router.get("/", authMiddleware, userController.getAllUsers);
router.get("/:id", authMiddleware, userController.getUserById);
router.post("/", authMiddleware, userController.createUser);
router.post("/:id/change-password", authMiddleware, userController.changePassword);
router.put("/:id", authMiddleware, userController.updateUser);
router.delete("/:id", authMiddleware, userController.deleteUser);


module.exports = router;
