const ContactLead = require("../models/ContactLead");

const createLead = async (req, res) => {
  const clientName = String(req.body.clientName || "").trim();
  const locality = String(req.body.locality || "").trim();
  const businessType = String(req.body.businessType || "").trim();
  const mainChallenge = String(req.body.mainChallenge || "").trim();

  if (!clientName || !locality || !businessType || !mainChallenge) {
    return res.status(400).json({
      message: "Client name, locality, business type, and main challenge are required."
    });
  }

  const lead = await ContactLead.create({
    clientName,
    locality,
    businessType,
    mainChallenge
  });

  return res.status(201).json({
    message: "Call request captured successfully.",
    lead
  });
};

module.exports = {
  createLead
};
