const User = require("../models/User");

const migrateLegacyUserRoles = async () => {
  const result = await User.updateMany(
    { role: "user" },
    {
      $set: { role: "freelancer" }
    }
  );

  if (result.modifiedCount > 0) {
    console.log(`[users] migrated ${result.modifiedCount} legacy user role(s) to freelancer`);
  }
};

module.exports = {
  migrateLegacyUserRoles
};
