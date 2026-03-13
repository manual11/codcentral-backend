const express = require("express");
const taskController = require("../controllers/taskController");
const { requireAuth } = require("../middleware/authMiddleware");
const { upload } = require("../config/upload");

const router = express.Router();

router.get("/dashboard", requireAuth, taskController.getDashboard);
router.get("/history", requireAuth, taskController.getHistory);
router.get("/:taskId", requireAuth, taskController.getTaskWorkspace);
router.post("/:taskId/start", requireAuth, taskController.startTask);
router.post("/:taskId/files", requireAuth, upload.array("files", 10), taskController.uploadTaskFiles);
router.post("/:taskId/complete", requireAuth, taskController.completeTask);

module.exports = router;
