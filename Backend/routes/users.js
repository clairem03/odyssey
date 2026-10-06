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
router.get("/", authMiddleware, userController.getAllUsers);
router.get("/:id", authMiddleware, userController.getUserById);
router.post("/", authMiddleware, userController.createUser);
router.put("/:id", authMiddleware, userController.updateUser);
router.put("/:id/password", authMiddleware, userController.changePassword);
router.delete("/:id", authMiddleware, userController.deleteUser);

module.exports = router;
