process.env.DB_FILE = "./data/test.db";
const request = require("supertest");
const app = require("../src/server");
const { initDb, run } = require("../src/db");

let token;

beforeAll(async () => {
  await initDb();
  const email = `test${Date.now()}@example.com`;
  const reg = await request(app).post("/api/auth/register").send({ email, password: "secret123" });
  token = reg.body.token;
});

test("health endpoint works", async () => {
  const res = await request(app).get("/api/health");
  expect(res.statusCode).toBe(200);
  expect(res.body.status).toBe("ok");
});

test("registration returns a token", async () => {
  const res = await request(app).post("/api/auth/register")
    .send({ email: `new${Date.now()}@example.com`, password: "secret123" });
  expect(res.statusCode).toBe(201);
  expect(res.body.token).toBeTruthy();
});

test("protected vehicles endpoint requires authentication", async () => {
  const res = await request(app).get("/api/vehicles");
  expect(res.statusCode).toBe(401);
});

test("authenticated user can view vehicles", async () => {
  await run("INSERT INTO vehicles(make,model,category,price,quantity) VALUES(?,?,?,?,?)",
    ["Test", "Car", "Sedan", 10000, 2]);
  const res = await request(app).get("/api/vehicles").set("Authorization", `Bearer ${token}`);
  expect(res.statusCode).toBe(200);
  expect(res.body.length).toBeGreaterThan(0);
});

test("cannot purchase an out-of-stock vehicle", async () => {
  const r = await run("INSERT INTO vehicles(make,model,category,price,quantity) VALUES(?,?,?,?,?)",
    ["Zero", "Stock", "SUV", 10000, 0]);
  const res = await request(app).post(`/api/vehicles/${r.id}/purchase`)
    .set("Authorization", `Bearer ${token}`);
  expect(res.statusCode).toBe(409);
});