/**
 * AdminDashboard.jsx — simple admin overview.
 *
 * - GET /api/admin/users    → all users (+ mechanic online flags)
 * - GET /api/admin/requests → all requests (+ driver/mechanic names)
 */
import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/users")
      .then((r) => setUsers(r.data.users))
      .catch((e) => setError(e.response?.data?.message || "Failed to load users"));
    api
      .get("/admin/requests")
      .then((r) => setRequests(r.data.requests))
      .catch(() => {});
  }, []);

  const statusColors = {
    Pending: "bg-yellow-100 text-yellow-800",
    Accepted: "bg-blue-100 text-blue-800",
    "In-Progress": "bg-purple-100 text-purple-800",
    Completed: "bg-green-100 text-green-800",
    Rejected: "bg-red-100 text-red-800",
  };

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
        <div>
          <h1 className="text-lg font-bold">🛡 Admin Dashboard</h1>
          <p className="text-xs text-slate-400">{user?.full_name}</p>
        </div>
        <button onClick={logout} className="rounded-lg bg-slate-700 px-4 py-1.5 text-sm hover:bg-slate-600">
          Logout
        </button>
      </header>

      <div className="space-y-8 p-6">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Total users</p>
            <p className="text-2xl font-bold text-slate-800">{users.length}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Total requests</p>
            <p className="text-2xl font-bold text-slate-800">{requests.length}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Online mechanics</p>
            <p className="text-2xl font-bold text-green-600">
              {users.filter((u) => u.role === "mechanic" && u.is_online === 1).length}
            </p>
          </div>
        </div>

        {/* Users table */}
        <section className="overflow-x-auto rounded-2xl bg-white shadow">
          <div className="border-b px-5 py-4">
            <h2 className="font-bold text-slate-800">👥 Users</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="px-5 py-3">{u.id}</td>
                  <td className="px-5 py-3 font-medium">{u.full_name}</td>
                  <td className="px-5 py-3">{u.email}</td>
                  <td className="px-5 py-3 capitalize">{u.role}</td>
                  <td className="px-5 py-3">{u.phone || "—"}</td>
                  <td className="px-5 py-3">
                    {u.role === "mechanic" ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        u.is_online === 1 ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                      }`}>
                        {u.is_online === 1 ? "Online" : "Offline"}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-400">{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Requests table */}
        <section className="overflow-x-auto rounded-2xl bg-white shadow">
          <div className="border-b px-5 py-4">
            <h2 className="font-bold text-slate-800">🆘 All Requests</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Driver</th>
                <th className="px-5 py-3">Mechanic</th>
                <th className="px-5 py-3">Distance</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-5 py-3">{r.id}</td>
                  <td className="px-5 py-3 font-medium">{r.breakdown_type}</td>
                  <td className="px-5 py-3">{r.driver_name}</td>
                  <td className="px-5 py-3">{r.mechanic_name || "—"}</td>
                  <td className="px-5 py-3">{r.distance_km ? `${r.distance_km} km` : "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColors[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-400">{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    No requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
