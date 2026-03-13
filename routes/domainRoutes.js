const express = require("express");
const domainController = require("../controllers/domainController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/check", domainController.checkDomain);
router.post("/register", requireAuth, domainController.registerDomain);
router.get("/registrations", requireAuth, domainController.listRegistrations);
router.get("/provider/list", requireAuth, domainController.listProviderDomains);

module.exports = router;
