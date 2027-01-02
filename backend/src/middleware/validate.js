export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues?.[0]?.message || "Invalid request payload";
      return res.status(400).json({ error: msg });
    }
    req.validated = parsed.data;
    next();
  };
}
