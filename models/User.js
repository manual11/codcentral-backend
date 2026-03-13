const mongoose = require("mongoose");

const paymentMethodSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["none", "mpesa", "binance"], default: "none" },
    accountName: { type: String, trim: true, default: "" },
    accountReference: { type: String, trim: true, default: "" },
    network: { type: String, trim: true, default: "" },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified"],
      default: "unverified"
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    username: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    locality: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 18 },
    employmentStatus: { type: String, required: true, trim: true },
    workExperience: { type: String, required: true, trim: true },
    skillset: { type: [String], default: [] },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    avatarUrl: { type: String, trim: true, default: "" },
    avatarImage: { type: mongoose.Schema.Types.ObjectId, ref: "ProfileImage", default: null },
    paymentMethod: { type: paymentMethodSchema, default: () => ({}) },
    referralCode: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "freelancer", "admin"], default: "freelancer" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
