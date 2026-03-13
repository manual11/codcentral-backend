const env = require("../config/env");
const { allowedTlds, isNamecheapConfigured, reservedDomains } = require("../config/domain");
const DomainRegistration = require("../models/DomainRegistration");
const {
  checkNamecheapAvailability,
  getNamecheapDomainList,
  registerNamecheapDomain
} = require("../services/namecheapService");
const { normalizeLabel } = require("../utils/domain");
const { emailPattern } = require("../utils/validators");

const checkDomain = async (req, res) => {
  const label = normalizeLabel(req.query.name);
  const tld = String(req.query.tld || "").toLowerCase();

  if (!label || label.length < 3) {
    return res.status(400).json({ message: "Domain name must be at least 3 characters." });
  }

  if (!allowedTlds.has(tld)) {
    return res.status(400).json({ message: "Unsupported domain extension." });
  }

  const domain = `${label}${tld}`;
  if (env.domainProvider === "namecheap") {
    if (!isNamecheapConfigured()) {
      return res.status(503).json({
        message:
          "Namecheap search is enabled but not fully configured. Set NAMECHEAP_API_USER, NAMECHEAP_API_KEY, NAMECHEAP_USERNAME, and NAMECHEAP_CLIENT_IP."
      });
    }

    try {
      const result = await checkNamecheapAvailability(domain);
      return res.json(result);
    } catch (error) {
      return res.status(502).json({ message: error.message || "Unable to check registrar availability." });
    }
  }

  const alreadyRequested = await DomainRegistration.exists({
    domain,
    status: { $ne: "failed" }
  });
  const reserved = reservedDomains.has(domain.toLowerCase());

  return res.json({
    domain,
    available: !(alreadyRequested || reserved),
    reason: reserved ? "taken" : alreadyRequested ? "pending_request" : "available"
  });
};

const registerDomain = async (req, res) => {
  const label = normalizeLabel(req.body.domainName);
  const tld = String(req.body.tld || "").toLowerCase();
  const fullName = String(req.body.fullName || req.user.fullName || "").trim();
  const email = String(req.body.email || req.user.email || "").trim().toLowerCase();
  const phone = String(req.body.phone || "").trim();

  if (!label || label.length < 3) {
    return res.status(400).json({ message: "Domain name must be at least 3 characters." });
  }

  if (!allowedTlds.has(tld)) {
    return res.status(400).json({ message: "Unsupported domain extension." });
  }

  if (!fullName || !email || !phone) {
    return res.status(400).json({ message: "Full name, email, and phone are required." });
  }

  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: "Invalid email address." });
  }

  const domain = `${label}${tld}`;
  const exists = await DomainRegistration.exists({ domain, status: { $ne: "failed" } });
  const reserved = reservedDomains.has(domain.toLowerCase());

  if (exists || reserved) {
    return res.status(409).json({ message: `${domain} is not available.` });
  }

  if (env.domainProvider === "namecheap") {
    if (!isNamecheapConfigured()) {
      return res.status(503).json({
        message:
          "Namecheap registration is enabled but not fully configured. Set NAMECHEAP_API_USER, NAMECHEAP_API_KEY, NAMECHEAP_USERNAME, and NAMECHEAP_CLIENT_IP."
      });
    }

    try {
      const availability = await checkNamecheapAvailability(domain);
      if (!availability.available) {
        return res.status(409).json({ message: `${domain} is not available.` });
      }

      const registrarRegistration = await registerNamecheapDomain({
        domain,
        fullName,
        email,
        phone
      });

      const created = await DomainRegistration.create({
        domain,
        fullName,
        email,
        phone,
        status: "completed",
        provider: "namecheap",
        providerMeta: registrarRegistration,
        user: req.user._id
      });

      return res.status(201).json({
        message: "Domain registered successfully with registrar.",
        registration: created
      });
    } catch (error) {
      return res.status(502).json({ message: error.message || "Registrar registration failed." });
    }
  }

  const created = await DomainRegistration.create({
    domain,
    fullName,
    email,
    phone,
    status: "pending",
    provider: "local",
    user: req.user._id
  });

  return res.status(201).json({
    message: "Domain registration request submitted successfully.",
    registration: created
  });
};

const listRegistrations = async (_req, res) => {
  const registrations = await DomainRegistration.find().sort({ createdAt: -1 }).lean();
  return res.json({ count: registrations.length, registrations });
};

const listProviderDomains = async (req, res) => {
  if (env.domainProvider !== "namecheap") {
    return res.status(400).json({
      message: "Provider list is only available when DOMAIN_PROVIDER=namecheap."
    });
  }

  try {
    const result = await getNamecheapDomainList({
      listType: req.query.listType || "ALL",
      searchTerm: req.query.searchTerm || "",
      page: req.query.page || 1,
      pageSize: req.query.pageSize || 20,
      sortBy: req.query.sortBy || "NAME"
    });
    return res.json(result);
  } catch (error) {
    return res.status(502).json({ message: error.message || "Unable to fetch domains from registrar." });
  }
};

module.exports = {
  checkDomain,
  listProviderDomains,
  listRegistrations,
  registerDomain
};
