const jwt = require("jsonwebtoken");
const env = require("../config/env");

const createAuthToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

const authCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProd,
  maxAge: 1000 * 60 * 60 * 24 * 7
});

const publicUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  username: user.username,
  locality: user.locality,
  age: user.age,
  employmentStatus: user.employmentStatus,
  workExperience: user.workExperience,
  skillset: user.skillset || [],
  email: user.email,
  phone: user.phone,
  avatarUrl: user.avatarUrl || "",
  avatarImageId:
    user.avatarImage && typeof user.avatarImage === "object" && user.avatarImage._id
      ? user.avatarImage._id
      : user.avatarImage || null,
  paymentMethod: user.paymentMethod || {
    type: "none",
    accountName: "",
    accountReference: "",
    network: "",
    verificationStatus: "unverified"
  },
  referralCode: user.referralCode || "",
  role: user.role === "user" ? "freelancer" : user.role,
  createdAt: user.createdAt
});

module.exports = {
  authCookieOptions,
  createAuthToken,
  publicUser
};
