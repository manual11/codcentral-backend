const bcrypt = require("bcryptjs");
const env = require("../config/env");
const User = require("../models/User");

const ensureAdminUser = async () => {
  if (!env.adminUsername || !env.adminPassword) return;

  const username = env.adminUsername.toLowerCase();
  const passwordHash = await bcrypt.hash(env.adminPassword, 12);

  await User.findOneAndUpdate(
    { username },
    {
      $set: {
        fullName: "CodCentral Admin",
        username,
        locality: "Nairobi",
        age: 30,
        employmentStatus: "Owner",
        workExperience: "Platform administration and client delivery oversight.",
        skillset: ["operations", "project management", "review"],
        referralCode: "",
        role: "admin",
        passwordHash
      },
      $unset: {
        email: 1,
        phone: 1
      }
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true
    }
  );
};

module.exports = {
  ensureAdminUser
};
