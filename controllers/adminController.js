const ContactLead = require("../models/ContactLead");
const Task = require("../models/Task");
const TaskSubmission = require("../models/TaskSubmission");
const User = require("../models/User");
const mongoose = require("mongoose");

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

const serializeTask = (task, submissions = []) => ({
  ...task,
  assets: serializeFiles(task.assets),
  submissions
});

const leadFallbackCollections = ["leads", "contactforms", "contact_requests"];

const normalizeLeadRecord = (lead) => ({
  _id: lead._id,
  clientName: lead.clientName || lead.name || lead.client || "Unknown client",
  locality: lead.locality || lead.location || "",
  businessType: lead.businessType || lead.business || lead.business_category || "",
  mainChallenge: lead.mainChallenge || lead.challenge || lead.message || "",
  createdAt: lead.createdAt || lead.created_at || new Date(0),
  updatedAt: lead.updatedAt || lead.updated_at || lead.createdAt || new Date(0)
});

const getAllLeads = async () => {
  const primaryLeads = await ContactLead.find().sort({ createdAt: -1 }).lean();
  if (primaryLeads.length) {
    return primaryLeads.map(normalizeLeadRecord);
  }

  const existingCollections = await ContactLead.db.db.listCollections().toArray();
  const existingNames = new Set(existingCollections.map((collection) => collection.name));

  for (const collectionName of leadFallbackCollections) {
    if (!existingNames.has(collectionName)) continue;

    const records = await ContactLead.db.db.collection(collectionName).find({}).sort({ createdAt: -1 }).toArray();
    if (records.length) {
      return records.map(normalizeLeadRecord);
    }
  }

  return [];
};

const getLeadById = async (leadId) => {
  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    return null;
  }

  const primaryLead = await ContactLead.findById(leadId).lean();
  if (primaryLead) {
    return normalizeLeadRecord(primaryLead);
  }

  const existingCollections = await ContactLead.db.db.listCollections().toArray();
  const existingNames = new Set(existingCollections.map((collection) => collection.name));

  for (const collectionName of leadFallbackCollections) {
    if (!existingNames.has(collectionName)) continue;

    const record = await ContactLead.db.db
      .collection(collectionName)
      .findOne({ _id: new mongoose.Types.ObjectId(leadId) });
    if (record) {
      return normalizeLeadRecord(record);
    }
  }

  return null;
};

const getAdminOverview = async (_req, res) => {
  console.log("[admin] overview request");
  const [tasks, submissions, freelancers, leads] = await Promise.all([
    Task.find().sort({ createdAt: -1 }).lean(),
    TaskSubmission.find().populate("user", "fullName username").lean(),
    User.find({ role: "freelancer" }).sort({ createdAt: -1 }).lean(),
    getAllLeads()
  ]);

  const submissionMap = new Map();

  for (const submission of submissions) {
    const key = String(submission.task);
    const current = submissionMap.get(key) || [];
    current.push({
      ...serializeSubmission(submission)
    });
    submissionMap.set(key, current);
  }

  return res.json({
    summary: {
      freelancerCount: freelancers.length,
      leadCount: leads.length,
      taskCount: tasks.filter((task) => task.isVisibleToFreelancers).length,
      archivedTaskCount: tasks.filter((task) => !task.isVisibleToFreelancers).length,
      activeSubmissionCount: submissions.filter((item) => item.status === "started").length
    },
    tasks: tasks
      .filter((task) => task.isVisibleToFreelancers)
      .map((task) => serializeTask(task, submissionMap.get(String(task._id)) || [])),
    freelancers,
    leads
  });
};

const getLeads = async (_req, res) => {
  const leads = await getAllLeads();
  return res.json({ leads });
};

const getTaskHistory = async (_req, res) => {
  const [tasks, submissions] = await Promise.all([
    Task.find({ isVisibleToFreelancers: false }).sort({ archivedAt: -1, updatedAt: -1 }).lean(),
    TaskSubmission.find().populate("user", "fullName username").lean()
  ]);

  const submissionMap = new Map();

  for (const submission of submissions) {
    const key = String(submission.task);
    const current = submissionMap.get(key) || [];
    current.push({
      ...serializeSubmission(submission)
    });
    submissionMap.set(key, current);
  }

  return res.json({
    tasks: tasks.map((task) => serializeTask(task, submissionMap.get(String(task._id)) || []))
  });
};

const getTaskDetail = async (req, res) => {
  const task = await Task.findById(req.params.taskId).lean();

  if (!task) {
    return res.status(404).json({ message: "Task not found." });
  }

  const submissions = await TaskSubmission.find({ task: task._id })
    .populate(
      "user",
      "fullName username email phone locality skillset avatarUrl paymentMethod employmentStatus workExperience"
    )
    .lean();

  const serializedSubmissions = submissions.map((submission) => serializeSubmission(submission));
  const paidAmount = serializedSubmissions.reduce((total, submission) => {
    if (submission.payout?.status !== "paid") return total;
    return total + Number(submission.payout?.amount || 0);
  }, 0);

  return res.json({
    task: serializeTask(task, serializedSubmissions),
    summary: {
      submissionCount: serializedSubmissions.length,
      completedCount: serializedSubmissions.filter((submission) => submission.status === "completed").length,
      paidAmount
    }
  });
};

const getLeadDetail = async (req, res) => {
  console.log("[admin] lead detail request", { leadId: req.params.leadId });
  const lead = await getLeadById(req.params.leadId);

  if (!lead) {
    return res.status(404).json({ message: "Lead not found." });
  }

  return res.json({ lead });
};

const getSubmissionDetail = async (req, res) => {
  const submission = await TaskSubmission.findById(req.params.submissionId)
    .populate(
      "user",
      "fullName username email phone locality skillset avatarUrl paymentMethod employmentStatus workExperience"
    )
    .populate("task", "title summary budget duration instructions starterLimit assets")
    .lean();

  if (!submission) {
    return res.status(404).json({ message: "Submission not found." });
  }

  return res.json({
    submission: {
      ...serializeSubmission(submission),
      task: submission.task
        ? {
            ...submission.task,
            assets: serializeFiles(submission.task.assets)
          }
        : null
    }
  });
};

const updateSubmissionReview = async (req, res) => {
  const feedbackMessage = String(req.body.feedbackMessage || "").trim();
  const payoutStatus = String(req.body.payoutStatus || "unpaid").trim().toLowerCase();
  const payoutAmount = Number(req.body.payoutAmount || 0);
  const payoutNote = String(req.body.payoutNote || "").trim();
  const qualityScoreRaw = req.body.qualityScore;
  const updates = {};

  if (feedbackMessage || req.body.feedbackMessage === "") {
    updates.adminFeedback = {
      message: feedbackMessage,
      updatedAt: feedbackMessage ? new Date() : null
    };
  }

  if (["unpaid", "pending", "paid"].includes(payoutStatus)) {
    updates.payout = {
      status: payoutStatus,
      amount: Number.isFinite(payoutAmount) ? payoutAmount : 0,
      note: payoutNote,
      updatedAt: new Date()
    };
  }

  if (qualityScoreRaw !== undefined && qualityScoreRaw !== "") {
    const qualityScore = Number(qualityScoreRaw);
    if (!Number.isFinite(qualityScore) || qualityScore < 0 || qualityScore > 100) {
      return res.status(400).json({ message: "Quality score must be between 0 and 100." });
    }
    updates.qualityScore = qualityScore;
  }

  const submission = await TaskSubmission.findById(req.params.submissionId)
    .populate(
      "user",
      "fullName username email phone locality skillset avatarUrl paymentMethod employmentStatus workExperience"
    )
    .populate("task", "title summary budget duration instructions starterLimit assets");

  if (!submission) {
    return res.status(404).json({ message: "Submission not found." });
  }

  Object.assign(submission, updates);
  await submission.save();

  return res.json({
    message: "Submission review updated successfully.",
    submission: {
      ...serializeSubmission(submission.toObject()),
      task: submission.task
        ? {
            ...submission.task.toObject(),
            assets: serializeFiles(submission.task.assets)
          }
        : null
    }
  });
};

const createTask = async (req, res) => {
  console.log("[admin] create task request", {
    title: req.body.title,
    assetCount: Array.isArray(req.files) ? req.files.length : 0,
    userId: String(req.user._id)
  });
  const title = String(req.body.title || "").trim();
  const summary = String(req.body.summary || "").trim();
  const budget = Number(req.body.budget);
  const duration = String(req.body.duration || "").trim();
  const instructions = String(req.body.instructions || "").trim();
  const starterLimit = Math.max(1, Number(req.body.starterLimit) || 3);

  if (!title || !summary || !duration || !instructions || !Number.isFinite(budget)) {
    return res.status(400).json({
      message: "Title, summary, budget, duration, and instructions are required."
    });
  }

  const assets = Array.isArray(req.files)
    ? req.files.map((file) => ({
        originalName: file.originalname,
        filename: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        relativePath: `uploads/${file.filename}`
      }))
    : [];

  const task = await Task.create({
    title,
    summary,
    budget,
    duration,
    instructions,
    starterLimit,
    assets,
    createdBy: req.user._id
  });

  return res.status(201).json({
    message: "Task created successfully.",
    task: {
      ...task.toObject(),
      assets: serializeFiles(task.assets)
    }
  });
};

const archiveTask = async (req, res) => {
  const task = await Task.findById(req.params.taskId);

  if (!task) {
    return res.status(404).json({ message: "Task not found." });
  }

  task.isVisibleToFreelancers = false;
  task.archivedAt = new Date();
  task.archivedBy = req.user._id;
  await task.save();

  return res.json({
    message: "Task removed from freelancer dashboards and moved to history.",
    task: {
      ...task.toObject(),
      assets: serializeFiles(task.assets)
    }
  });
};

module.exports = {
  archiveTask,
  createTask,
  getLeads,
  getLeadDetail,
  getAdminOverview,
  getTaskDetail,
  getTaskHistory,
  getSubmissionDetail,
  updateSubmissionReview
};
