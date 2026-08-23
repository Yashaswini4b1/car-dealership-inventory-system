const jwt = require("jsonwebtoken");

const secret = process.env.JWT_SECRET || "dev-secret";

function sign(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, secret, { expiresIn: "2h" });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required" });
  try {
    req.user = jwt.verify(token, secret);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "ADMIN") return res.status(403).json({ message: "Admin only" });
  next();
}

module.exports = { sign, requireAuth, requireAdmin };