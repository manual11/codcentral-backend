const dotenv = require("dotenv");

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 3001,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  mongodbUri: String(process.env.MONGODB_URI || "").trim(),
  jwtSecret: String(process.env.JWT_SECRET || "").trim(),
  jwtExpiresIn: String(process.env.JWT_EXPIRES_IN || "7d"),
  authCookieName: String(process.env.AUTH_COOKIE_NAME || "codcentral_auth"),
  isProd: process.env.NODE_ENV === "production",
  adminUsername: String(process.env.ADMIN_USERNAME || "codcentraladmin").trim(),
  adminPassword: String(process.env.ADMIN_PASSWORD || "CodcentralAdmin123!").trim(),
  domainProvider: String(process.env.DOMAIN_PROVIDER || "local").toLowerCase(),
  namecheapApiUrl: process.env.NAMECHEAP_API_URL || "https://api.sandbox.namecheap.com/xml.response",
  namecheapApiUser: String(process.env.NAMECHEAP_API_USER || "").trim(),
  namecheapApiKey: String(process.env.NAMECHEAP_API_KEY || "").trim(),
  namecheapUsername: String(process.env.NAMECHEAP_USERNAME || "").trim(),
  namecheapClientIp: String(process.env.NAMECHEAP_CLIENT_IP || "").trim(),
  namecheapYears: Number(process.env.NAMECHEAP_YEARS || 1),
  namecheapNameservers:
    process.env.NAMECHEAP_NAMESERVERS || "dns1.registrar-servers.com,dns2.registrar-servers.com",
  namecheapOrganization: process.env.NAMECHEAP_ORGANIZATION || "Codcentral",
  namecheapJobTitle: process.env.NAMECHEAP_JOB_TITLE || "Owner",
  namecheapAddress1: process.env.NAMECHEAP_ADDRESS1 || "Nairobi",
  namecheapCity: process.env.NAMECHEAP_CITY || "Nairobi",
  namecheapState: process.env.NAMECHEAP_STATE || "Nairobi",
  namecheapPostalCode: process.env.NAMECHEAP_POSTAL_CODE || "00100",
  namecheapCountry: process.env.NAMECHEAP_COUNTRY || "KE"
};

module.exports = env;
