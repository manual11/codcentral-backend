const Task = require("../models/Task");
const TaskSubmission = require("../models/TaskSubmission");
const { ensureSeedTasks } = require("../services/taskService");
const { publicUser } = require("../utils/auth");

const serializeFiles = (files = []) =>
  files.map((file) => ({
    ...file,
    downloadUrl: `/${file.relativePath.replace(/\\/g, "/")}`
  }));

const serializeSubmission = (submission) => ({
  ...submission,
  files: serializeFiles(submission.files),
  adminFeedback: submission.adminFeedback || {
    message: "",
    updatedAt: null
  },
  payout: submission.payout || {
    status: "unpaid",
    amount: 0,
    note: "",
    updatedAt: null
  }
});

const getDashboard = async (req, res) => {
  console.log("[tasks] dashboard request", {
    userId: String(req.user._id),
    role: req.user.role
  });

  await ensureSeedTasks();

  const [tasks, submissions] = await Promise.all([
    Task.find({ isActive: true, isVisibleToFreelancers: true }).sort({ createdAt: -1 }).lean(),
    TaskSubmission.find({}).lean()
  ]);

  const submissionMap = new Map();
  const startedCountMap = new Map();
  const userSubmissions = [];

  for (const submission of submissions) {
    const taskId = String(submission.task);
    startedCountMap.set(taskId, (startedCountMap.get(taskId) || 0) + 1);

    if (String(submission.user) === String(req.user._id)) {
      userSubmissions.push(submission);
      submissionMap.set(taskId, submission);
    }
  }

  const taskCards = tasks.map((task) => {
    const taskId = String(task._id);
    const submission = submissionMap.get(taskId);
    return {
      ...task,
      startedCount: startedCountMap.get(taskId) || 0,
      availableSlots: Math.max(0, (task.starterLimit || 3) - (startedCountMap.get(taskId) || 0)),
      assets: serializeFiles(task.assets),
      submission: submission ? serializeSubmission(submission) : null
    };
  });

  const startedTasks = taskCards.filter((task) => task.submission?.status === "started");
  const queueTasks = taskCards.filter((task) => !task.submission && task.availableSlots > 0);
  const fullTasks = taskCards.filter((task) => !task.submission && task.availableSlots === 0);
  const completedSubmissions = userSubmissions.filter((submission) => submission.status === "completed");
  const earned = completedSubmissions.reduce((sum, submission) => sum + Number(submission.earnedAmount || 0), 0);
  const ratedCompletedTasks = completedSubmissions.filter((submission) => Number.isFinite(submission.qualityScore));
  const rating = ratedCompletedTasks.length
    ? ratedCompletedTasks.reduce((sum, submission) => sum + Number(submission.qualityScore || 0), 0) /
      ratedCompletedTasks.length /
      20
    : completedSubmissions.length
      ? 4.5
      : 0;

  return res.json({
    profile: publicUser(req.user),
    summary: {
      tasksStarted: startedTasks.length,
      tasksCompleted: completedSubmissions.length,
      earned,
      queueCount: queueTasks.length,
      fullCount: fullTasks.length,
      publishedCount: taskCards.length,
      rating
    },
    publishedTasks: taskCards,
    startedTasks,
    queueTasks,
    fullTasks
  });
};

const getHistory = async (req, res) => {
  const [submissions, allSubmissions] = await Promise.all([
    TaskSubmission.find({
      user: req.user._id,
      status: "completed"
    })
      .populate("task")
      .sort({ completedAt: -1, createdAt: -1 })
      .lean(),
    TaskSubmission.find({}).lean()
  ]);

  const startedCountMap = new Map();

  for (const submission of allSubmissions) {
    const taskId = String(submission.task);
    startedCountMap.set(taskId, (startedCountMap.get(taskId) || 0) + 1);
  }

  const historyTasks = submissions
    .filter((submission) => submission.task)
    .map((submission) => ({
      ...submission.task,
      assets: serializeFiles(submission.task.assets),
      startedCount: startedCountMap.get(String(submission.task._id)) || 0,
      availableSlots: 0,
      submission: serializeSubmission(submission),
      isArchivedFromLiveDashboard: !submission.task.isVisibleToFreelancers
    }));

  return res.json({
    historyTasks
  });
};

const getTaskWorkspace = async (req, res) => {
  const [task, submission, startedCount] = await Promise.all([
    Task.findById(req.params.taskId).lean(),
    TaskSubmission.findOne({
      task: req.params.taskId,
      user: req.user._id
    }).lean(),
    TaskSubmission.countDocuments({ task: req.params.taskId })
  ]);

  if (!task) {
    return res.status(404).json({ message: "Task not found." });
  }

  if (!submission) {
    return res.status(404).json({ message: "Start the task before opening its workspace." });
  }

  return res.json({
    task: {
      ...task,
      assets: serializeFiles(task.assets),
      startedCount,
      availableSlots: Math.max(0, (task.starterLimit || 3) - startedCount),
      submission: serializeSubmission(submission)
    }
  });
};

const startTask = async (req, res) => {
  await ensureSeedTasks();

  const task = await Task.findOne({ _id: req.params.taskId, isActive: true });
  if (!task) {
    return res.status(404).json({ message: "Task not found." });
  }

  const existing = await TaskSubmission.findOne({ task: task._id, user: req.user._id });
  if (existing) {
    return res.status(409).json({ message: "You have already joined this task." });
  }

  const startedCount = await TaskSubmission.countDocuments({ task: task._id });
  if (startedCount >= task.starterLimit) {
    return res.status(409).json({ message: "This task queue is already full." });
  }

  const submission = await TaskSubmission.create({
    task: task._id,
    user: req.user._id
  });

  return res.status(201).json({
    message: "Task started successfully.",
    submission
  });
};

const uploadTaskFiles = async (req, res) => {
  const submission = await TaskSubmission.findOne({
    task: req.params.taskId,
    user: req.user._id
  });

  if (!submission) {
    return res.status(404).json({ message: "Start the task before uploading files." });
  }

  const files = Array.isArray(req.files)
    ? req.files.map((file) => ({
        originalName: file.originalname,
        filename: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        relativePath: `uploads/${file.filename}`
      }))
    : [];

  submission.files = [...submission.files, ...files];
  await submission.save();

  return res.json({
    message: "Files uploaded successfully.",
    files: serializeFiles(submission.files)
  });
};

const completeTask = async (req, res) => {
  const submission = await TaskSubmission.findOne({
    task: req.params.taskId,
    user: req.user._id
  });

  if (!submission) {
    return res.status(404).json({ message: "Task submission not found." });
  }

  submission.status = "completed";
  submission.completedAt = new Date();

  const task = await Task.findById(req.params.taskId).lean();
  submission.earnedAmount = Number(task?.budget || 0);

  await submission.save();

  return res.json({
    message: "Task marked as completed.",
    submission: {
      ...submission.toObject(),
      files: serializeFiles(submission.files)
    }
  });
};

module.exports = {
  completeTask,
  getDashboard,
  getHistory,
  getTaskWorkspace,
  startTask,
  uploadTaskFiles
};
