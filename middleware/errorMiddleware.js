const errorHandler = (err, _req, res, _next) => {
  console.error("[error]", {
    method: _req.method,
    path: _req.originalUrl,
    message: err?.message || "Server error.",
    stack: err?.stack
  });
  if (res.headersSent) return;
  res.status(500).json({ message: err?.message || "Server error." });
};

module.exports = {
  errorHandler
};
