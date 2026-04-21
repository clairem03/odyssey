const express = require("express");
const router = express.Router();
const registrationController = require("../controllers/registrationsController");

// Note: /full must come before /:id or Express will match "full" as an id
router.get("/full", registrationController.getFullRegistrations);
router.get("/", registrationController.getAllRegistrations);
router.get("/:id", registrationController.getRegistrationById);
router.post("/", registrationController.createRegistration);
router.put("/:id", registrationController.updateRegistration);
router.delete("/:id", registrationController.deleteRegistration);

module.exports = router;
