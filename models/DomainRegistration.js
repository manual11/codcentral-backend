const mongoose = require("mongoose");

const domainRegistrationSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true, lowercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    status: { type: String, enum: ["pending", "completed", "failed"], required: true },
    provider: { type: String, enum: ["local", "namecheap"], required: true },
    providerMeta: { type: mongoose.Schema.Types.Mixed, default: null },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

domainRegistrationSchema.index({ domain: 1, status: 1 });

module.exports = mongoose.model("DomainRegistration", domainRegistrationSchema);
