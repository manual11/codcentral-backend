const express = require("express");
const adminController = require("../controllers/adminController");
const { upload } = require("../config/upload");
const { requireAdmin, requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/overview", requireAuth, requireAdmin, adminController.getAdminOverview);
router.get("/leads", requireAuth, requireAdmin, adminController.getLeads);
router.get("/tasks/history", requireAuth, requireAdmin, adminController.getTaskHistory);
router.get("/tasks/:taskId", requireAuth, requireAdmin, adminController.getTaskDetail);
router.get("/leads/:leadId", requireAuth, requireAdmin, adminController.getLeadDetail);
router.get("/submissions/:submissionId", requireAuth, requireAdmin, adminController.getSubmissionDetail);
router.patch("/submissions/:submissionId", requireAuth, requireAdmin, adminController.updateSubmissionReview);
router.patch("/tasks/:taskId/archive", requireAuth, requireAdmin, adminController.archiveTask);
router.post("/tasks", requireAuth, requireAdmin, upload.array("assets", 10), adminController.createTask);

module.exports = router;
