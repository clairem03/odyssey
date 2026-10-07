const express = require("express");
const router = express.Router();
const programController = require("../controllers/programsController");
const authMiddleware = require("../middleware/auth");
// const adminMiddleware = require("../middleware/admin");
const orgMiddleware = require("../middleware/organization");


router.get("/", programController.getAllPrograms);
router.get("/mine", authMiddleware, orgMiddleware, programController.getOrgPrograms);
router.get("/:id", programController.getProgramById);
router.post("/", authMiddleware, orgMiddleware, programController.createProgram);
router.put("/:id", authMiddleware, orgMiddleware, programController.updateProgram);
router.delete("/:id", authMiddleware, orgMiddleware, programController.deleteProgram);
//leaders
router.get("/:id/leaders", authMiddleware, orgMiddleware, programController.getLeaders);
router.post("/:id/leaders", authMiddleware, orgMiddleware, programController.addLeader); 
router.delete("/:id/leaders/:userId", authMiddleware, orgMiddleware, programController.deleteLeader);
module.exports = router;
