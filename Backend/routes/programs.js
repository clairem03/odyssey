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
router.get("/announcements", authMiddleware, programController.getAllAnnouncements);
router.get("/announcements/unread", authMiddleware, programController.getUnreadAnnouncements);
router.get("/:id", programController.getProgramById);
router.post("/", authMiddleware, orgMiddleware, programController.createProgram);
// org owner of this program OR a trip leader assigned to it can update it
const orgOrLeader = async (req, res, next) => {
  const { id } = req.params;
  const db = require("../db");
  try {
    if (req.user?.role === "organization") {
      const orgResult = await db.query(
        `SELECT 1 FROM programs p
         JOIN organizations o ON o.organization_id = p.organization_id
         WHERE p.program_id = $1 AND o.user_id = $2`,
        [id, req.user.id]
      );
      if (orgResult.rows.length > 0) return next();
      return res.status(403).json({ message: "Forbidden" });
    }
    const result = await db.query(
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
router.post("/announcements/:announcementId/read", authMiddleware,programController.markAnnouncementRead);
router.delete("/announcements/:announcementId", authMiddleware, programController.deleteAnnouncement);

// image upload
router.post("/:id/image", authMiddleware, orgMiddleware, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No image file provided" });
  const imageUrl = `/uploads/trips/${req.file.filename}`;
  try {
    await db.query("UPDATE programs SET image_url=$1 WHERE program_id=$2", [imageUrl, req.params.id]);
    res.json({ image_url: imageUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save image" });
  }
});

module.exports = router;
