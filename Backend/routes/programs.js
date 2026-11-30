const express = require("express");
const router = express.Router();
const programController = require("../controllers/programsController");
const authMiddleware = require("../middleware/auth");
// const adminMiddleware = require("../middleware/admin");
const orgMiddleware = require("../middleware/organization");
const upload = require("../utils/upload");
const db = require("../db");


router.get("/", programController.getAllPrograms);
router.get("/mine", authMiddleware, orgMiddleware, programController.getOrgPrograms);
router.get("/leading", authMiddleware, programController.getLeadingPrograms);
router.get("/:id", programController.getProgramById);
router.post("/", authMiddleware, orgMiddleware, programController.createProgram);
// org users OR trip leaders can update a program
const orgOrLeader = async (req, res, next) => {
  if (req.user?.role === "organization") return next();
  const { id } = req.params;
  try {
    const result = await require("../db").query(
      "SELECT 1 FROM program_leaders WHERE program_id = $1 AND user_id = $2",
      [id, req.user.id]
    );
    if (result.rows.length > 0) return next();
    return res.status(403).json({ message: "Forbidden" });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
};

router.put("/:id", authMiddleware, orgOrLeader, programController.updateProgram);
router.delete("/:id", authMiddleware, orgMiddleware, programController.deleteProgram);
//leaders
router.get("/:id/leaders", authMiddleware, programController.getLeaders);
router.post("/:id/leaders", authMiddleware, orgMiddleware, programController.addLeader);
router.delete("/:id/leaders/:userId", authMiddleware, orgMiddleware, programController.deleteLeader);

// announcements
router.post("/:id/announce", authMiddleware, programController.announceToParticipants);

// image upload
router.post("/:id/image", authMiddleware, orgMiddleware, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No image file provided" });
  const imageUrl = `/uploads/trips/${req.file.filename}`;
  try {
    await db.query("UPDATE programs SET image_url=$1 WHERE id=$2", [imageUrl, req.params.id]);
    res.json({ image_url: imageUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save image" });
  }
});

module.exports = router;
