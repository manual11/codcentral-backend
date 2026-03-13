const mongoose = require("mongoose");
const env = require("../config/env");
const { isNamecheapConfigured } = require("../config/domain");

const getHealth = (_req, res) => {
  res.json({
    ok: true,
    service: "codcentral-server",
    domainProvider: env.domainProvider,
    namecheapConfigured: isNamecheapConfigured(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
};

module.exports = {
  getHealth
};
