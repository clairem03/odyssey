const express = require("express");
const router = express.Router();
const registrationController = require("../controllers/registrationsController");
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
const orgOrLeader = async (req, res, next) => {
    const id = req.params.id || req.query.programId;

    if (!id) {
        return res.status(400).json({
            message: "Program ID is required"
        });
    }
  const db = require("../db");

  try {
    // Check organization ownership
    if (req.user?.role === "organization") {
      const orgResult = await db.query(
        `SELECT 1 FROM programs p
         JOIN organizations o ON o.organization_id = p.organization_id
         WHERE p.program_id = $1 AND o.user_id = $2`,
        [id, req.user.id]
      );

      if (orgResult.rows.length > 0) return next();
    }

    // Check trip leadership
    const result = await db.query(
      `SELECT 1 FROM program_leaders
       WHERE program_id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (result.rows.length > 0) return next();

    return res.status(403).json({ message: "Forbidden" });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
// Note: /full must come before /:id or Express will match "full" as an id
//adding adminMiddleware to /full route will break my trips it gets called a lot by org and trip leaders too
router.get("/full", authMiddleware, registrationController.getFullRegistrations);
router.get("/", authMiddleware, registrationController.getAllRegistrations);
router.get("/:id", authMiddleware, registrationController.getRegistrationById);
router.post("/", authMiddleware, registrationController.createRegistration);
router.post("/pay", authMiddleware, registrationController.payRegistrations);
router.patch(
  "/:id/payment",
  authMiddleware,
  registrationControllersController.markAsPaid
);
router.put("/:id", authMiddleware, registrationController.updateRegistration);
router.delete("/:id", authMiddleware, registrationController.deleteRegistration);

module.exports = router;
