const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    relativePath: { type: String, required: true }
  },
  { _id: false }
);

const taskSubmissionSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["started", "completed"], default: "started" },
    earnedAmount: { type: Number, default: 0, min: 0 },
    qualityScore: { type: Number, default: null, min: 0, max: 100 },
    adminFeedback: {
      message: { type: String, default: "" },
      updatedAt: { type: Date, default: null }
    },
    payout: {
      status: {
        type: String,
        enum: ["unpaid", "pending", "paid"],
        default: "unpaid"
      },
      amount: { type: Number, default: 0, min: 0 },
      note: { type: String, default: "" },
      updatedAt: { type: Date, default: null }
    },
    files: { type: [fileSchema], default: [] },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

taskSubmissionSchema.index({ task: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("TaskSubmission", taskSubmissionSchema);
