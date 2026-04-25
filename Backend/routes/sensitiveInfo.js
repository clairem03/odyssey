const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const sensitiveInfoController = require("../controllers/sensitiveInfoController");

router.get("/users/:id/sensitive", authMiddleware, sensitiveInfoController.getSensitiveInfo);
router.put("/users/:id/sensitive", authMiddleware, sensitiveInfoController.updateSensitiveInfo);

module.exports = router;
