/**
 * Register.jsx — registration form → POST /api/auth/register
 * Role selector: driver / mechanic / admin (in MVP any role is allowed).
 */
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "driver",
    phone: "",
    experience_years: 0,
    skills: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { ...form };
      if (form.role !== "mechanic") {
        delete payload.experience_years;
        delete payload.skills;
      }
      const { data } = await api.post("/auth/register", payload);
      login(data.user, data.token);
      if (data.user.role === "driver") navigate("/driver");
      else if (data.user.role === "mechanic") navigate("/mechanic");
      else navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"
      >
        <h1 className="mb-1 text-2xl font-bold text-slate-800">Create account</h1>
        <p className="mb-6 text-sm text-slate-500">Join the Breakdown Assistant network</p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
        <input required value={form.full_name} onChange={set("full_name")}
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none" />

        <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
        <input type="email" required value={form.email} onChange={set("email")}
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none" />

        <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
        <input type="password" required minLength={6} value={form.password} onChange={set("password")}
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none" />

        <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
        <input value={form.phone} onChange={set("phone")}
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none"
          placeholder="Optional" />

        <label className="mb-1 block text-sm font-medium text-slate-700">Role</label>
        <select value={form.role} onChange={set("role")}
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none">
          <option value="driver">Driver</option>
          <option value="mechanic">Mechanic</option>
          <option value="admin">Admin</option>
        </select>

        {form.role === "mechanic" && (
          <>
            <label className="mb-1 block text-sm font-medium text-slate-700">Years of experience</label>
            <input type="number" min={0} value={form.experience_years} onChange={set("experience_years")}
              className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none" />

            <label className="mb-1 block text-sm font-medium text-slate-700">Skills</label>
            <input value={form.skills} onChange={set("skills")}
              className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-blue-500 focus:outline-none"
              placeholder="e.g. tyres, battery, engine" />
          </>
        )}

        <button type="submit" disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          {loading ? "Creating…" : "Register"}
        </button>

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
