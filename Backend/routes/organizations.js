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

// Org user fetching their own org (must come before /:id to avoid "me" being treated as an id)
router.get("/me", authMiddleware, adminOrOrg, orgController.getMyOrganization);

// Admin or organization
router.get("/:id", authMiddleware, adminOrOrg, orgController.getOrganizationById);
router.put("/:id", authMiddleware, adminOrOrg, orgController.updateOrganization);
router.delete("/:id", authMiddleware, adminOrOrg, orgController.deleteOrganization);


module.exports = router;
