const bcrypt = require("bcryptjs");
const fs = require("fs/promises");
const env = require("../config/env");
const ProfileImage = require("../models/ProfileImage");
const User = require("../models/User");
const { authCookieOptions, createAuthToken, publicUser } = require("../utils/auth");
const { emailPattern, phonePattern } = require("../utils/validators");

const removeFileIfPresent = async (filePath) => {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn("[auth] could not remove file", { filePath, message: error.message });
    }
  }
};

const register = async (req, res) => {
  const fullName = String(req.body.fullName || "").trim();
  const username = req.body.username ? String(req.body.username).trim().toLowerCase() : null;
  const locality = String(req.body.locality || "").trim();
  const age = Number(req.body.age);
  const employmentStatus = String(req.body.employmentStatus || "").trim();
  const workExperience = String(req.body.workExperience || "").trim();
  const skillset = Array.isArray(req.body.skillset)
    ? req.body.skillset.map((item) => String(item).trim()).filter(Boolean)
    : String(req.body.skillset || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
  const emailRaw = String(req.body.email || "").trim().toLowerCase();
  const phone = String(req.body.phone || "").trim();
  const referralCode = String(req.body.referralCode || "").trim();
  const password = String(req.body.password || "");
  const email = emailRaw || undefined;

  if (!fullName || !locality || !employmentStatus || !workExperience || !password || !Number.isFinite(age)) {
    return res.status(400).json({
      message:
        "Name, locality, age, employment status, work experience, and password are required."
    });
  }

  if (age < 18) {
    return res.status(400).json({ message: "Freelancers must be at least 18 years old." });
  }

  if (!email && !phone) {
    return res.status(400).json({ message: "Provide at least a phone number or an email address." });
  }

  if (email && !emailPattern.test(email)) {
    return res.status(400).json({ message: "Invalid email address." });
  }

  if (phone && !phonePattern.test(phone)) {
    return res.status(400).json({ message: "Invalid phone number." });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  const lookup = [];
  if (email) lookup.push({ email });
  if (phone) lookup.push({ phone });
  if (username) lookup.push({ username });

  const existing = lookup.length ? await User.findOne({ $or: lookup }).lean() : null;
  if (existing) {
    return res.status(409).json({ message: "That email or phone number is already registered." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    fullName,
    username,
    locality,
    age,
    employmentStatus,
    workExperience,
    skillset,
    email,
    phone: phone || undefined,
    referralCode,
    passwordHash
  });

  const token = createAuthToken(user);
  res.cookie(env.authCookieName, token, authCookieOptions());

  return res.status(201).json({
    message: "Account created successfully.",
    user: publicUser(user)
  });
};

const login = async (req, res) => {
  const rawIdentifier = String(req.body.identifier || req.body.email || req.body.phone || "").trim();
  const identifier = rawIdentifier.toLowerCase();
  const password = String(req.body.password || "");

  console.log("[auth] login attempt", {
    identifier: rawIdentifier,
    path: req.originalUrl
  });

  if (!identifier || !password) {
    return res.status(400).json({ message: "Phone/email and password are required." });
  }

  const user = await User.findOne({
    $or: [{ email: identifier }, { phone: rawIdentifier }, { username: identifier }]
  });
  if (!user) {
    console.log("[auth] login user not found", { identifier: rawIdentifier });
    return res.status(401).json({ message: "Invalid phone/email or password." });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    console.log("[auth] login password mismatch", { userId: String(user._id), identifier: rawIdentifier });
    return res.status(401).json({ message: "Invalid phone/email or password." });
  }

  const token = createAuthToken(user);
  res.cookie(env.authCookieName, token, authCookieOptions());

  console.log("[auth] login success", {
    userId: String(user._id),
    role: user.role,
    identifier: rawIdentifier
  });

  return res.json({
    message: "Logged in successfully.",
    user: publicUser(user)
  });
};

const logout = (_req, res) => {
  res.clearCookie(env.authCookieName, authCookieOptions());
  return res.json({ message: "Logged out successfully." });
};

const updateProfile = async (req, res) => {
  const updates = {};
  const fullName = String(req.body.fullName || "").trim();
  const locality = String(req.body.locality || "").trim();
  const phone = String(req.body.phone || "").trim();
  const emailRaw = String(req.body.email || "").trim().toLowerCase();
  const skillset = String(req.body.skillset || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (fullName) updates.fullName = fullName;
  if (locality) updates.locality = locality;

  if (emailRaw) {
    if (!emailPattern.test(emailRaw)) {
      return res.status(400).json({ message: "Invalid email address." });
    }
    updates.email = emailRaw;
  }

  if (phone) {
    if (!phonePattern.test(phone)) {
      return res.status(400).json({ message: "Invalid phone number." });
    }
    updates.phone = phone;
  }

  if (skillset.length) {
    updates.skillset = skillset;
  }

  if (req.file) {
    if (!String(req.file.mimetype || "").startsWith("image/")) {
      await removeFileIfPresent(req.file.path);
      return res.status(400).json({ message: "Profile picture must be an image file." });
    }

    const avatarSource = ["camera", "gallery", "upload"].includes(String(req.body.avatarSource || "").trim())
      ? String(req.body.avatarSource).trim()
      : "upload";
    const publicUrl = `/uploads/${req.file.filename}`;
    const previousImages = await ProfileImage.find({
      user: req.user._id,
      kind: "avatar",
      isActive: true
    }).lean();

    await ProfileImage.updateMany(
      { user: req.user._id, kind: "avatar", isActive: true },
      { $set: { isActive: false } }
    );

    const avatarImage = await ProfileImage.create({
      user: req.user._id,
      kind: "avatar",
      source: avatarSource,
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: req.file.path,
      publicUrl,
      isActive: true
    });

    updates.avatarUrl = publicUrl;
    updates.avatarImage = avatarImage._id;

    await Promise.all(
      previousImages.map(async (image) => {
        await removeFileIfPresent(image.storagePath);
      })
    );

    if (previousImages.length) {
      await ProfileImage.deleteMany({
        _id: { $in: previousImages.map((image) => image._id) }
      });
    }
  }

  const paymentType = String(req.body.paymentType || "none").trim().toLowerCase();
  const accountName = String(req.body.paymentAccountName || "").trim();
  const accountReference = String(req.body.paymentAccountReference || "").trim();
  const network = String(req.body.paymentNetwork || "").trim();

  if (["none", "mpesa", "binance"].includes(paymentType)) {
    updates.paymentMethod = {
      type: paymentType,
      accountName,
      accountReference,
      network,
      verificationStatus:
        paymentType === "none"
          ? "unverified"
          : accountReference
            ? "pending"
            : "unverified"
    };
  }

  const duplicateFilters = [];
  if (updates.email) duplicateFilters.push({ email: updates.email, _id: { $ne: req.user._id } });
  if (updates.phone) duplicateFilters.push({ phone: updates.phone, _id: { $ne: req.user._id } });

  if (duplicateFilters.length) {
    const duplicate = await User.findOne({ $or: duplicateFilters }).lean();
    if (duplicate) {
      return res.status(409).json({ message: "That email or phone number is already in use." });
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true }).lean();

  return res.json({
    message: "Profile updated successfully.",
    user: publicUser(user)
  });
};

const getCurrentUser = (req, res) => {
  console.log("[auth] me", {
    userId: String(req.user._id),
    role: req.user.role
  });
  return res.json({ user: publicUser(req.user) });
};

module.exports = {
  getCurrentUser,
  login,
  logout,
  updateProfile,
  register
};
