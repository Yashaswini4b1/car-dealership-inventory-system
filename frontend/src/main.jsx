import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import "./index.css";

const API = "http://localhost:5000/api";
const client = axios.create({ baseURL: API });

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ make:"", model:"", category:"SUV", price:"", quantity:"" });
  const [error, setError] = useState("");

  const auth = { headers: { Authorization: `Bearer ${token}` } };

  async function load(q = "") {
    try {
      const url = q ? `/vehicles/search?make=${encodeURIComponent(q)}` : "/vehicles";
      const r = await client.get(url, auth);
      setVehicles(r.data);
    } catch (e) { setError(e.response?.data?.message || "Could not load vehicles"); }
  }

  useEffect(() => { if (token) load(); }, [token]);

  async function login(e) {
    e.preventDefault(); setError("");
    try {
      const r = await client.post("/auth/login", { email: e.target.email.value, password: e.target.password.value });
      localStorage.setItem("token", r.data.token); localStorage.setItem("user", JSON.stringify(r.data.user));
      setToken(r.data.token); setUser(r.data.user);
    } catch (e) { setError(e.response?.data?.message || "Login failed"); }
  }

  async function register(e) {
    e.preventDefault(); setError("");
    try {
      const r = await client.post("/auth/register", { email: e.target.email.value, password: e.target.password.value });
      localStorage.setItem("token", r.data.token); localStorage.setItem("user", JSON.stringify(r.data.user));
      setToken(r.data.token); setUser(r.data.user);
    } catch (e) { setError(e.response?.data?.message || "Registration failed"); }
  }

  async function purchase(id) {
    try { await client.post(`/vehicles/${id}/purchase`, {}, auth); load(search); }
    catch (e) { setError(e.response?.data?.message || "Purchase failed"); }
  }

  async function addVehicle(e) {
    e.preventDefault();
    try { await client.post("/vehicles", { ...form, price:Number(form.price), quantity:Number(form.quantity) }, auth);
      setForm({ make:"", model:"", category:"SUV", price:"", quantity:"" }); load(search);
    } catch (e) { setError(e.response?.data?.message || "Admin action failed"); }
  }

  async function restock(id) {
    const quantity = prompt("How many vehicles to add?");
    if (!quantity) return;
    try { await client.post(`/vehicles/${id}/restock`, { quantity:Number(quantity) }, auth); load(search); }
    catch (e) { setError(e.response?.data?.message || "Restock failed"); }
  }

  async function remove(id) {
    if (!confirm("Delete this vehicle?")) return;
    try { await client.delete(`/vehicles/${id}`, auth); load(search); }
    catch (e) { setError(e.response?.data?.message || "Delete failed"); }
  }

  if (!token) return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-slate-800">🚗 AutoStock</h1>
        <p className="text-slate-500 mb-6">Car Dealership Inventory</p>
        {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</p>}
        <form onSubmit={login} className="space-y-3">
          <input name="email" placeholder="Email" className="w-full border p-3 rounded-lg" required />
          <input name="password" type="password" placeholder="Password" className="w-full border p-3 rounded-lg" required />
          <button className="w-full bg-slate-900 text-white p-3 rounded-lg">Login</button>
        </form>
        <div className="my-5 border-t" />
        <form onSubmit={register} className="space-y-3">
          <input name="email" placeholder="New email" className="w-full border p-3 rounded-lg" required />
          <input name="password" type="password" placeholder="New password (6+ chars)" className="w-full border p-3 rounded-lg" required />
          <button className="w-full bg-blue-600 text-white p-3 rounded-lg">Register</button>
        </form>
        <p className="text-xs text-slate-400 mt-5">Admin demo: admin@example.com / Admin@123</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
        <div><h1 className="text-2xl font-bold">🚗 AutoStock</h1><p className="text-slate-400 text-sm">{user?.email} · {user?.role}</p></div>
        <button onClick={() => {localStorage.clear(); setToken(null); setUser(null)}} className="bg-white/10 px-4 py-2 rounded-lg">Logout</button>
      </header>
      <main className="max-w-6xl mx-auto p-6">
        {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}
        <div className="flex gap-2 mb-6">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by make..." className="flex-1 border p-3 rounded-lg" />
          <button onClick={() => load(search)} className="bg-blue-600 text-white px-5 rounded-lg">Search</button>
          <button onClick={() => {setSearch("");load()}} className="border px-5 rounded-lg">Reset</button>
        </div>

        {user?.role === "ADMIN" && (
          <form onSubmit={addVehicle} className="bg-white p-5 rounded-xl shadow mb-6">
            <h2 className="font-bold text-lg mb-3">Admin · Add Vehicle</h2>
            <div className="grid md:grid-cols-5 gap-2">
              {["make","model","category","price","quantity"].map(k =>
                <input key={k} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}
                  placeholder={k} type={["price","quantity"].includes(k)?"number":"text"}
                  className="border p-2 rounded" required />
              )}
            </div>
            <button className="mt-3 bg-green-600 text-white px-5 py-2 rounded">Add Vehicle</button>
          </form>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {vehicles.map(v => (
            <div key={v.id} className="bg-white rounded-2xl shadow p-5">
              <div className="text-sm text-blue-600 font-semibold">{v.category}</div>
              <h2 className="text-xl font-bold">{v.make} {v.model}</h2>
              <p className="text-2xl font-bold mt-2">${Number(v.price).toLocaleString()}</p>
              <p className={v.quantity ? "text-green-600" : "text-red-600"}>Stock: {v.quantity}</p>
              <button disabled={!v.quantity} onClick={()=>purchase(v.id)}
                className="mt-4 w-full bg-slate-900 disabled:bg-slate-300 text-white p-2 rounded-lg">
                {v.quantity ? "Purchase" : "Out of stock"}
              </button>
              {user?.role === "ADMIN" && <div className="flex gap-2 mt-2">
                <button onClick={()=>restock(v.id)} className="flex-1 bg-green-100 text-green-700 p-2 rounded">Restock</button>
                <button onClick={()=>remove(v.id)} className="flex-1 bg-red-100 text-red-700 p-2 rounded">Delete</button>
              </div>}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);