const mongoose = require("mongoose");

const contactLeadSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    businessType: { type: String, required: true, trim: true },
    mainChallenge: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ContactLead", contactLeadSchema);
