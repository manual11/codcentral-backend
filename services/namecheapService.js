const { XMLParser } = require("fast-xml-parser");
const env = require("../config/env");
const { splitFullName } = require("../utils/domain");

const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "" });

const getErrorsFromNamecheapResponse = (apiResponse) => {
  const errorsNode = apiResponse?.Errors?.Error;
  if (!errorsNode) return [];

  const list = Array.isArray(errorsNode) ? errorsNode : [errorsNode];
  return list
    .map((item) => {
      if (typeof item === "string") return item;
      if (item?.["#text"]) return String(item["#text"]);
      return "";
    })
    .filter(Boolean);
};

const callNamecheap = async (command, params = {}) => {
  if (!env.namecheapApiUser || !env.namecheapApiKey || !env.namecheapUsername || !env.namecheapClientIp) {
    throw new Error(
      "Namecheap is not fully configured. Set NAMECHEAP_API_USER, NAMECHEAP_API_KEY, NAMECHEAP_USERNAME, NAMECHEAP_CLIENT_IP."
    );
  }

  const query = new URLSearchParams({
    ApiUser: env.namecheapApiUser,
    ApiKey: env.namecheapApiKey,
    UserName: env.namecheapUsername,
    ClientIp: env.namecheapClientIp,
    Command: command
  });

  for (const [key, value] of Object.entries(params)) {
    query.append(key, String(value));
  }

  const response = await fetch(`${env.namecheapApiUrl}?${query.toString()}`);
  const body = await response.text();

  if (!response.ok) {
    throw new Error(`Registrar request failed with status ${response.status}.`);
  }

  const parsed = xmlParser.parse(body);
  const apiResponse = parsed?.ApiResponse;
  if (!apiResponse) {
    throw new Error("Invalid response from registrar.");
  }

  const status = String(apiResponse.Status || "").toUpperCase();
  if (status !== "OK") {
    const errors = getErrorsFromNamecheapResponse(apiResponse);
    throw new Error(errors.join(" | ") || "Registrar returned an error.");
  }

  return apiResponse;
};

const checkNamecheapAvailability = async (domain) => {
  const apiResponse = await callNamecheap("namecheap.domains.check", {
    DomainList: domain
  });

  const resultNode = apiResponse?.CommandResponse?.DomainCheckResult;
  const result = Array.isArray(resultNode) ? resultNode[0] : resultNode;
  const available = String(result?.Available || "").toLowerCase() === "true";

  return { domain, available, reason: available ? "available" : "taken" };
};

const getNamecheapDomainList = async ({
  listType = "ALL",
  searchTerm = "",
  page = 1,
  pageSize = 20,
  sortBy = "NAME"
}) => {
  const safeListType = String(listType || "ALL").toUpperCase();
  const safeSortBy = String(sortBy || "NAME").toUpperCase();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(100, Math.max(10, Number(pageSize) || 20));

  const apiResponse = await callNamecheap("namecheap.domains.getList", {
    ListType: safeListType,
    SearchTerm: String(searchTerm || ""),
    Page: safePage,
    PageSize: safePageSize,
    SortBy: safeSortBy
  });

  const commandResponse = apiResponse?.CommandResponse || {};
  const listResult = commandResponse?.DomainGetListResult || {};
  const rawDomains = listResult?.Domain;
  const domains = (Array.isArray(rawDomains) ? rawDomains : rawDomains ? [rawDomains] : []).map((domain) => ({
    id: domain.ID || null,
    name: domain.Name || null,
    user: domain.User || null,
    created: domain.Created || null,
    expires: domain.Expires || null,
    isExpired: String(domain.IsExpired || "").toLowerCase() === "true",
    isLocked: String(domain.IsLocked || "").toLowerCase() === "true",
    autoRenew: String(domain.AutoRenew || "").toLowerCase() === "true",
    whoisGuard: domain.WhoisGuard || null,
    isPremium: String(domain.IsPremium || "").toLowerCase() === "true",
    isOurDNS: String(domain.IsOurDNS || "").toLowerCase() === "true"
  }));

  const paging = commandResponse?.Paging || {};
  return {
    totalItems: Number(paging.TotalItems || domains.length || 0),
    currentPage: Number(paging.CurrentPage || safePage),
    pageSize: Number(paging.PageSize || safePageSize),
    domains
  };
};

const registerNamecheapDomain = async ({ domain, fullName, email, phone }) => {
  const { firstName, lastName } = splitFullName(fullName);

  const contactFields = {
    FirstName: firstName,
    LastName: lastName,
    OrganizationName: env.namecheapOrganization,
    JobTitle: env.namecheapJobTitle,
    Address1: env.namecheapAddress1,
    City: env.namecheapCity,
    StateProvince: env.namecheapState,
    PostalCode: env.namecheapPostalCode,
    Country: env.namecheapCountry,
    Phone: phone,
    EmailAddress: email
  };

  const params = {
    DomainName: domain,
    Years: env.namecheapYears,
    Nameservers: env.namecheapNameservers
  };

  for (const contactType of ["Registrant", "Tech", "Admin", "AuxBilling"]) {
    for (const [field, value] of Object.entries(contactFields)) {
      params[`${contactType}${field}`] = value;
    }
  }

  const apiResponse = await callNamecheap("namecheap.domains.create", params);
  const createNode = apiResponse?.CommandResponse?.DomainCreateResult || {};
  const registered = String(createNode.Registered || "").toLowerCase() === "true";

  if (!registered) {
    throw new Error("Registrar did not confirm registration.");
  }

  return {
    domain,
    orderId: createNode.OrderID || null,
    transactionId: createNode.TransactionID || null,
    chargedAmount: createNode.ChargedAmount || null
  };
};

module.exports = {
  checkNamecheapAvailability,
  getNamecheapDomainList,
  registerNamecheapDomain
};
