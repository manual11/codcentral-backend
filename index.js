const app = require("./app");
const env = require("./config/env");
const { connectDb } = require("./config/db");
const { ensureAdminUser } = require("./services/adminService");
const { ensureSeedTasks } = require("./services/taskService");
const { migrateLegacyUserRoles } = require("./services/userService");

connectDb()
  .then(() => {
    return Promise.all([ensureAdminUser(), ensureSeedTasks(), migrateLegacyUserRoles()]);
  })
  .then(() => {
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error.message || error);
    process.exit(1);
  });
