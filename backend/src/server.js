require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const { run, get, all, initDb } = require("./db");
const { sign, requireAuth, requireAdmin } = require("./auth");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6)
      return res.status(400).json({ message: "Email and password (6+ chars) are required" });
    const hash = await bcrypt.hash(password, 10);
    const result = await run("INSERT INTO users(email,password,role) VALUES(?,?,?)", [email, hash, "USER"]);
    const user = { id: result.id, email, role: "USER" };
    res.status(201).json({ user, token: sign(user) });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return res.status(409).json({ message: "Email already registered" });
    res.status(500).json({ message: "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await get("SELECT * FROM users WHERE email=?", [email]);
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(401).json({ message: "Invalid credentials" });
  const safe = { id: user.id, email: user.email, role: user.role };
  res.json({ user: safe, token: sign(safe) });
});

app.get("/api/vehicles", requireAuth, async (req, res) => {
  const rows = await all("SELECT * FROM vehicles ORDER BY id DESC");
  res.json(rows);
});

app.get("/api/vehicles/search", requireAuth, async (req, res) => {
  const { make, model, category, minPrice, maxPrice } = req.query;
  let sql = "SELECT * FROM vehicles WHERE 1=1";
  const p = [];
  if (make) { sql += " AND LOWER(make) LIKE LOWER(?)"; p.push(`%${make}%`); }
  if (model) { sql += " AND LOWER(model) LIKE LOWER(?)"; p.push(`%${model}%`); }
  if (category) { sql += " AND LOWER(category) LIKE LOWER(?)"; p.push(`%${category}%`); }
  if (minPrice !== undefined && minPrice !== "") { sql += " AND price >= ?"; p.push(Number(minPrice)); }
  if (maxPrice !== undefined && maxPrice !== "") { sql += " AND price <= ?"; p.push(Number(maxPrice)); }
  res.json(await all(sql + " ORDER BY id DESC", p));
});

app.post("/api/vehicles", requireAuth, requireAdmin, async (req, res) => {
  const { make, model, category, price, quantity } = req.body;
  if (!make || !model || !category || price === undefined || quantity === undefined)
    return res.status(400).json({ message: "All vehicle fields are required" });
  const result = await run(
    "INSERT INTO vehicles(make,model,category,price,quantity) VALUES(?,?,?,?,?)",
    [make, model, category, Number(price), Number(quantity)]
  );
  res.status(201).json(await get("SELECT * FROM vehicles WHERE id=?", [result.id]));
});

app.put("/api/vehicles/:id", requireAuth, requireAdmin, async (req, res) => {
  const { make, model, category, price, quantity } = req.body;
  const result = await run(
    "UPDATE vehicles SET make=?,model=?,category=?,price=?,quantity=? WHERE id=?",
    [make, model, category, Number(price), Number(quantity), req.params.id]
  );
  if (!result.changes) return res.status(404).json({ message: "Vehicle not found" });
  res.json(await get("SELECT * FROM vehicles WHERE id=?", [req.params.id]));
});

app.delete("/api/vehicles/:id", requireAuth, requireAdmin, async (req, res) => {
  const result = await run("DELETE FROM vehicles WHERE id=?", [req.params.id]);
  if (!result.changes) return res.status(404).json({ message: "Vehicle not found" });
  res.json({ message: "Vehicle deleted" });
});

app.post("/api/vehicles/:id/purchase", requireAuth, async (req, res) => {
  const vehicle = await get("SELECT * FROM vehicles WHERE id=?", [req.params.id]);
  if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });
  if (vehicle.quantity <= 0) return res.status(409).json({ message: "Vehicle is out of stock" });
  await run("UPDATE vehicles SET quantity=quantity-1 WHERE id=? AND quantity>0", [req.params.id]);
  res.json(await get("SELECT * FROM vehicles WHERE id=?", [req.params.id]));
});

app.post("/api/vehicles/:id/restock", requireAuth, requireAdmin, async (req, res) => {
  const amount = Number(req.body.quantity);
  if (!Number.isInteger(amount) || amount <= 0) return res.status(400).json({ message: "Quantity must be a positive integer" });
  const result = await run("UPDATE vehicles SET quantity=quantity+? WHERE id=?", [amount, req.params.id]);
  if (!result.changes) return res.status(404).json({ message: "Vehicle not found" });
  res.json(await get("SELECT * FROM vehicles WHERE id=?", [req.params.id]));
});

async function seed() {
  await initDb();
  const admin = await get("SELECT id FROM users WHERE email=?", ["admin@example.com"]);
  if (!admin) {
    const hash = await bcrypt.hash("Admin@123", 10);
    await run("INSERT INTO users(email,password,role) VALUES(?,?,?)", ["admin@example.com", hash, "ADMIN"]);
  }
  const count = await get("SELECT COUNT(*) AS c FROM vehicles");
  if (count.c === 0) {
    const demo = [
      ["Toyota", "Camry", "Sedan", 28000, 5],
      ["Honda", "City", "Sedan", 18000, 3],
      ["BMW", "X5", "SUV", 75000, 2],
      ["Tesla", "Model 3", "Electric", 42000, 0]
    ];
    for (const v of demo) await run("INSERT INTO vehicles(make,model,category,price,quantity) VALUES(?,?,?,?,?)", v);
  }
}

if (require.main === module) {
  seed().then(() => app.listen(process.env.PORT || 5000, () => console.log("Backend running on http://localhost:5000")));
}

module.exports = app;