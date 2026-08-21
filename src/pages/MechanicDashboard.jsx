/**
 * MechanicDashboard.jsx — the mechanic's cockpit.
 *
 * - Toggle Online / Offline (POST /api/mechanic/toggle-online)
 * - Push own GPS location so drivers can see them on the map
 * - View pending SOS requests → Accept / Reject
 * - Track accepted requests: In-Progress → Completed
 */
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import api from "../api";
import { useAuth } from "../context/AuthContext";

/* Emoji markers via divIcon */
const mkIcon = (emoji, size = 40) =>
  L.divIcon({
    className: "custom-marker",
    html: `<div style="font-size:${size}px;text-shadow:0 1px 3px rgba(0,0,0,.4)">${emoji}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const carIcon = mkIcon("🚗", 44);
const mechIcon = mkIcon("🧑‍🔧");

export default function MechanicDashboard() {
  const { user, logout } = useAuth();

  const [online, setOnline] = useState(user?.is_online ?? false);
  const [position, setPosition] = useState(null);
  const [pending, setPending] = useState([]);          // unassigned SOS requests
  const [mine, setMine] = useState([]);                // requests assigned to me
  const [mechanics, setMechanics] = useState([]);      // other mechanics on map
  const [error, setError] = useState("");

  // ---------------------------------------------------------------
  // Polling every 5s for both queues + nearby mechanics
  // ---------------------------------------------------------------
  useEffect(() => {
    const refresh = () => {
      api.get("/requests/for-mechanic").then((r) => setPending(r.data.requests)).catch(() => {});
      api.get("/requests/my").then((r) => setMine(r.data.requests)).catch(() => {});
      api.get("/requests/nearby-mechanics").then((r) => setMechanics(r.data.mechanics)).catch(() => {});
    };
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------
  // Grab mechanic's own GPS (needed to appear on the map)
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        setPosition(coords);
        api.post("/mechanic/location", { latitude: coords[0], longitude: coords[1] }).catch(() => {});
      },
      () => setError("GPS access denied — others cannot see your location")
    );
  }, []);

  // ---------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------
  async function toggleOnline() {
    try {
      const { data } = await api.post("/mechanic/toggle-online");
      setOnline(data.is_online);
    } catch (err) {
      setError(err.response?.data?.message || "Toggle failed");
    }
  }

  async function act(id, action) {
    try {
      await api.post(`/requests/${id}/${action}`);
      // refresh immediately for a snappy UI
      api.get("/requests/for-mechanic").then((r) => setPending(r.data.requests)).catch(() => {});
      api.get("/requests/my").then((r) => setMine(r.data.requests)).catch(() => {});
    } catch (err) {
      setError(err.response?.data?.message || "Action failed");
    }
  }

  // ---------------------------------------------------------------
  // Small shared card styling
  // ---------------------------------------------------------------
  const statusColors = {
    Pending: "bg-yellow-100 text-yellow-800",
    Accepted: "bg-blue-100 text-blue-800",
    "In-Progress": "bg-purple-100 text-purple-800",
    Completed: "bg-green-100 text-green-800",
    Rejected: "bg-red-100 text-red-800",
  };

  function RequestCard({ r, mineFlag }) {
    return (
      <div className="rounded-xl border border-slate-200 p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-bold">#{r.id} — {r.breakdown_type}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColors[r.status]}`}>
            {r.status}
          </span>
        </div>
        <p className="mb-1 text-sm text-slate-600">
          Driver: <b>{r.driver_name}</b> {r.driver_phone ? `• ${r.driver_phone}` : ""}
        </p>
        {r.description && <p className="mb-2 text-sm text-slate-500">{r.description}</p>}
        {r.distance_km != null && (
          <p className="mb-2 text-xs text-slate-400">Distance: {r.distance_km} km</p>
        )}

        {!mineFlag && r.status === "Pending" && (
          <div className="mt-2 flex gap-2">
            <button onClick={() => act(r.id, "accept")}
              className="flex-1 rounded-lg bg-blue-600 py-1.5 text-sm font-semibold text-white hover:bg-blue-700">
              ✅ Accept
            </button>
            <button onClick={() => act(r.id, "reject")}
              className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50">
              ❌
            </button>
          </div>
        )}

        {mineFlag && r.status === "Accepted" && (
          <button onClick={() => act(r.id, "progress")}
            className="mt-2 w-full rounded-lg bg-purple-600 py-1.5 text-sm font-semibold text-white hover:bg-purple-700">
            🛠 Mark In-Progress
          </button>
        )}
        {mineFlag && r.status === "In-Progress" && (
          <button onClick={() => act(r.id, "complete")}
            className="mt-2 w-full rounded-lg bg-green-600 py-1.5 text-sm font-semibold text-white hover:bg-green-700">
            ✔ Mark Completed
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
        <div>
          <h1 className="text-lg font-bold">🔧 Mechanic Console</h1>
          <p className="text-xs text-slate-400">{user?.full_name}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleOnline}
            className={`rounded-lg px-4 py-1.5 text-sm font-bold ${
              online ? "bg-green-500 text-white hover:bg-green-600" : "bg-slate-600 text-slate-200 hover:bg-slate-500"
            }`}
          >
            {online ? "🟢 ONLINE" : "⚪ OFFLINE"}
          </button>
          <button onClick={logout} className="rounded-lg bg-slate-700 px-4 py-1.5 text-sm hover:bg-slate-600">
            Logout
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-6 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_380px]">
        {/* ---- Left: map + queues ---- */}
        <div className="flex flex-col gap-6">
          <div className="h-[420px] overflow-hidden rounded-2xl border shadow-lg">
            {position ? (
              <MapContainer center={position} zoom={14} scrollWheelZoom>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={position} icon={mechIcon}>
                  <Popup>🧑‍🔧 You ({online ? "ONLINE" : "OFFLINE"})</Popup>
                </Marker>
                {mechanics
                  .filter((m) => m.mechanic_id !== user?.id)
                  .map((m) => (
                    <Marker key={m.mechanic_id} position={[m.latitude, m.longitude]} icon={mechIcon}>
                      <Popup>🧑‍🔧 {m.full_name}</Popup>
                    </Marker>
                  ))}
              </MapContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">Locating GPS…</div>
            )}
          </div>

          {/* My assigned requests */}
          <div>
            <h2 className="mb-2 text-lg font-bold text-slate-800">📋 My Requests</h2>
            {mine.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
                No active requests. Go online and accept one!
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {mine.map((r) => (
                  <RequestCard key={r.id} r={r} mineFlag />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ---- Right: pending SOS queue ---- */}
        <div>
          <h2 className="mb-2 text-lg font-bold text-slate-800">
            🆘 Pending SOS {online ? "" : "(go online to receive)"}
          </h2>
          <div className="flex flex-col gap-3">
            {pending.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
                No pending requests right now.
              </p>
            ) : (
              pending.map((r) => <RequestCard key={r.id} r={r} mineFlag={false} />)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
