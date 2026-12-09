const express = require("express");
const router = express.Router();
const registrationController = require("../controllers/registrationsController");
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
// Note: /full must come before /:id or Express will match "full" as an id
router.get("/full", authMiddleware, adminMiddleware, registrationController.getFullRegistrations);
router.get("/", authMiddleware, registrationController.getAllRegistrations);
router.get("/:id", authMiddleware, registrationController.getRegistrationById);
router.post("/", authMiddleware, registrationController.createRegistration);
router.post("/pay", authMiddleware, registrationController.payRegistrations);
router.put("/:id", authMiddleware, registrationController.updateRegistration);
router.delete("/:id", authMiddleware, registrationController.deleteRegistration);

module.exports = router;
