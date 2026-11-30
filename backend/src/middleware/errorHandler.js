export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Shob error { message } format e jay, frontend toast eta-i dekhay
export function errorHandler(err, req, res, _next) {
  if (err.code === "ER_DUP_ENTRY") {
    const message = err.sqlMessage?.includes("uq_users_email")
      ? "A user with this email already exists."
      : "This item already exists.";
    return res.status(409).json({ message });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Internal server error." : err.message });
}