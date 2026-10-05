const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
const orgController = require("../controllers/orgController");

const adminOrOrg = (req, res, next) => {
  if (req.user?.role === "admin" || req.user?.role === "organization") return next();
  return res.status(403).json({ message: "Forbidden" });
};

// Admin only
router.get("/", authMiddleware, adminMiddleware, orgController.getAllOrganizations);
router.post("/", authMiddleware, adminMiddleware, orgController.createOrganization);

// Admin or organization
router.get("/:id/organization", authMiddleware, adminOrOrg, orgController.getOrganizationById);
router.put("/:id", authMiddleware, adminOrOrg, orgController.updateOrganization);
router.delete("/:id", authMiddleware, adminOrOrg, orgController.deleteOrganization);

module.exports = router;
