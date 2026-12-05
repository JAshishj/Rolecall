export function notFound(req, res) {
  res.status(404).json({ error: "Not found." });
}

export function errorHandler(error, req, res, next) {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Send valid JSON." });
  }
  console.error(error);
  return res.status(500).json({ error: "Something went wrong on the server." });
}
