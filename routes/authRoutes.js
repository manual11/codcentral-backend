const express = require("express");
const authController = require("../controllers/authController");
const { upload } = require("../config/upload");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.get("/me", requireAuth, authController.getCurrentUser);
router.patch("/profile", requireAuth, upload.single("avatar"), authController.updateProfile);

module.exports = router;
