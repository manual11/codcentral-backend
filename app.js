const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const env = require("./config/env");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const domainRoutes = require("./routes/domainRoutes");
const leadRoutes = require("./routes/leadRoutes");
const systemRoutes = require("./routes/systemRoutes");
const taskRoutes = require("./routes/taskRoutes");
const { disableApiCache } = require("./middleware/cacheMiddleware");
const { errorHandler } = require("./middleware/errorMiddleware");

const app = express();
app.set("etag", false);

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true
  })
);
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api", disableApiCache);

app.use("/api", systemRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/domain", domainRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/tasks", taskRoutes);

app.use(errorHandler);

module.exports = app;
