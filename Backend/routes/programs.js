const express = require("express");
const router = express.Router();
const programController = require("../controllers/programsController");
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

router.get("/", programController.getAllPrograms);
router.get("/:id", programController.getProgramById);
router.post("/", authMiddleware, adminMiddleware, programController.createProgram);
router.put("/:id", authMiddleware, adminMiddleware, programController.updateProgram);
router.delete("/:id", authMiddleware, adminMiddleware, programController.deleteProgram);

module.exports = router;
