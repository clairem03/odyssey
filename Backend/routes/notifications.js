const express = require("express");
const router = express.Router();
const notificationsController = require("../controllers/notificationsController");
const authMiddleware = require("../middleware/auth");

router.get("/", authMiddleware, notificationsController.getNotifications);
router.get("/unread-count", authMiddleware, notificationsController.getUnreadCount);
router.put("/read-all", authMiddleware, notificationsController.markAllRead);
router.put("/:id/read", authMiddleware, notificationsController.markRead);

module.exports = router;
