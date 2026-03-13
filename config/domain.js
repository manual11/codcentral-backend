const env = require("./env");

const reservedDomains = new Set(["google.com", "facebook.com", "x.com", "openai.com"]);
const allowedTlds = new Set([".co.ke", ".ke", ".com", ".org", ".net"]);

const isNamecheapConfigured = () =>
  Boolean(env.namecheapApiUser && env.namecheapApiKey && env.namecheapUsername && env.namecheapClientIp);

module.exports = {
  allowedTlds,
  isNamecheapConfigured,
  reservedDomains
};
