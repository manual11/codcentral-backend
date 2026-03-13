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

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    budget: { type: Number, required: true, min: 0 },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, required: true, trim: true },
    assets: { type: [fileSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    starterLimit: { type: Number, default: 3, min: 1 },
    isActive: { type: Boolean, default: true },
    isVisibleToFreelancers: { type: Boolean, default: true },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
