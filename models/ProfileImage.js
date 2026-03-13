const mongoose = require("mongoose");

const profileImageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["avatar"], default: "avatar", required: true },
    source: { type: String, enum: ["gallery", "camera", "upload"], default: "upload" },
    originalName: { type: String, required: true, trim: true },
    filename: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0 },
    storagePath: { type: String, required: true, trim: true },
    publicUrl: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

profileImageSchema.index({ user: 1, kind: 1, isActive: 1 });

module.exports = mongoose.model("ProfileImage", profileImageSchema);
