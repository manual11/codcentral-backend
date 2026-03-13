const mongoose = require("mongoose");
const env = require("./env");

const connectDb = async () => {
  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is required.");
  }

  if (!env.jwtSecret) {
    throw new Error("JWT_SECRET is required.");
  }

  await mongoose.connect(env.mongodbUri);
};

module.exports = { connectDb };
