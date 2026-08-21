/**
 * DriverDashboard.jsx — the driver's cockpit.
 *
 * - Send SOS: browser Geolocation API captures GPS
 * - Leaflet map (OpenStreetMap tiles, free) shows driver + nearby mechanics
 * - Status polling every 5s via GET /api/requests/:id/status
 * - Rate the mechanic after completion
 */
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import api from "../api";
import { useAuth } from "../context/AuthContext";

/* Custom markers using Leaflet's built-in divIcon + emoji */
const driverIcon = (h = 36) =>
  L.divIcon({
    className: "custom-marker",
    html: `<div style="font-size:${h}px;text-shadow:0 1px 3px rgba(0,0,0,.4)">${h === 36 ? "🚗" : "🧑‍🔧"}</div>`,
    iconSize: [h, h],
    iconAnchor: [h / 2, h / 2],
  });

// Larger icons for map markers
const carIcon = driverIcon(44);
const mechIcon = driverIcon(40);

const BREAKDOWN_TYPES = [
  "Flat Tyre",
  "Battery / No Start",
  "Engine Failure",
  "Brakes",
  "Transmission",
  "Overheating",
  "Electrical / Lights",
  "Fuel System",
  "Other",
];

export default function DriverDashboard() {
  const { user, logout } = useAuth();

  const [position, setPosition] = useState(null);   // driver GPS
  const [request, setRequest] = useState(null);     // active SOS request
  const [mechanics, setMechanics] = useState([]);   // map markers
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(0);
  const [rated, setRated] = useState(false);

  const lastStatus = useRef("");

  // ---------------------------------------------------------------
  // On mount: grab browser GPS (Geolocation API, free)
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
      (err) => setError("GPS permission denied — please allow location access"),
      { enableHighAccuracy: true }
    );
  }, []);

  // ---------------------------------------------------------------
  // Load nearby online mechanics (map markers)
  // ---------------------------------------------------------------
  useEffect(() => {
    api
      .get(`/requests/nearby-mechanics?latitude=${position?.[0]}&longitude=${position?.[1]}`)
      .then((res) => setMechanics(res.data.mechanics))
      .catch(() => {});
  }, [request, position]);

  // ---------------------------------------------------------------
  // Status polling — every 5 seconds (as soon as there is a request)
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!request) return;
    const interval = setInterval(() => {
      api
        .get(`/requests/${request.id}/status`)
        .then((res) => {
          const newStatus = res.data.request.status;
          // Only update state when something actually changed
          if (newStatus !== lastStatus.current) {
            lastStatus.current = newStatus;
            setRequest((r) => ({ ...r, ...res.data.request }));
          }
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [request]);

  // ---------------------------------------------------------------
  // Send SOS
  // ---------------------------------------------------------------
  async function sendSOS(e) {
    e.preventDefault();
    if (!position) return setError("Waiting for GPS location…");
    setSending(true);
    setError("");
    try {
      const { data } = await api.post("/requests/sos", {
        breakdown_type: e.target.breakdown_type.value,
        description: e.target.description.value,
        latitude: position[0],
        longitude: position[1],
        mechanic_id: selectedMechanic?.mechanic_id,
      });
      lastStatus.current = "Pending";
      setRequest(data.request);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send SOS");
    } finally {
      setSending(false);
    }
  }

  // ---------------------------------------------------------------
  // Cancel / rate
  // ---------------------------------------------------------------
  async function rateMechanic() {
    try {
      await api.post(`/requests/${request.id}/rate`, { score: rating });
      setRated(true);
    } catch (err) {
      setError(err.response?.data?.message || "Rating failed");
    }
  }

  // ---------------------------------------------------------------
  // UI helpers
  // ---------------------------------------------------------------
  const statusColors = {
    Pending: "bg-yellow-100 text-yellow-800",
    Accepted: "bg-blue-100 text-blue-800",
    "In-Progress": "bg-purple-100 text-purple-800",
    Completed: "bg-green-100 text-green-800",
    Rejected: "bg-red-100 text-red-800",
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
        <div>
          <h1 className="text-lg font-bold">🚨 Breakdown Assistant</h1>
          <p className="text-xs text-slate-400">Logged in as {user?.full_name} (Driver)</p>
        </div>
        <button onClick={logout} className="rounded-lg bg-slate-700 px-4 py-1.5 text-sm hover:bg-slate-600">
          Logout
        </button>
      </header>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_420px]">
        {/* ---- Left: map ---- */}
        <div className="h-[560px] overflow-hidden rounded-2xl border shadow-lg">
          {position ? (
            <MapContainer center={position} zoom={14} scrollWheelZoom>
              {/* OpenStreetMap — free tiles, no API key */}
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={position} icon={carIcon}>
                <Popup>🚗 You are here</Popup>
              </Marker>
              {mechanics.map((m) => (
                <Marker key={m.mechanic_id} position={[m.latitude, m.longitude]} icon={mechIcon} eventHandlers={{ click: () => setSelectedMechanic(m) }}>
                  <Popup>
                    <b>🧑‍🔧 {m.full_name}</b>
                    <br />
                    Skills: {m.skills || "—"}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              Locating GPS…
            </div>
          )}
        </div>

        {/* ---- Right: SOS panel / status ---- */}
        <div className="flex flex-col gap-4">
          {!request ? (
            /* ---------- SOS form ---------- */
            <form onSubmit={sendSOS} className="rounded-2xl bg-white p-6 shadow-lg">
              <h2 className="mb-4 text-lg font-bold text-slate-800">🆘 Send SOS</h2>

              {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
              )}
              {position && (
                <p className="mb-4 text-xs text-slate-500">
                  📍 GPS: {position[0].toFixed(5)}, {position[1].toFixed(5)}
                </p>
              )}

              <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{selectedMechanic ? `Selected workshop: ${selectedMechanic.workshop_name || selectedMechanic.full_name} (${selectedMechanic.distance_km} km)` : "Click a mechanic marker on the map to choose a workshop."}</p>
              <label className="mb-1 block text-sm font-medium text-slate-700">Breakdown type</label>
              <select
                name="breakdown_type"
                className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5"
              >
                {BREAKDOWN_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              <label className="mb-1 block text-sm font-medium text-slate-700">Description (optional)</label>
              <textarea
                name="description"
                rows={3}
                className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2.5"
                placeholder="What happened?"
              />

              <button
                type="submit"
                disabled={sending || !position || !selectedMechanic}
                className="w-full rounded-lg bg-red-600 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {sending ? "Sending…" : "🆘 SEND SOS"}
              </button>
            </form>
          ) : (
            /* ---------- Live status ---------- */
            <div className="rounded-2xl bg-white p-6 shadow-lg">
              <h2 className="mb-2 text-lg font-bold text-slate-800">Request #{request.id}</h2>
              <span className={`mb-4 inline-block rounded-full px-3 py-1 text-sm font-semibold ${statusColors[request.status]}`}>
                {request.status}
              </span>

              <p className="mb-1 text-sm text-slate-600">
                <b>Problem:</b> {request.breakdown_type}
              </p>
              {request.distance_km != null && (
                <p className="mb-1 text-sm text-slate-600">
                  <b>Mechanic distance:</b> {request.distance_km} km
                </p>
              )}
              {request.mechanic_name && (
                <p className="mb-1 text-sm text-slate-600">
                  <b>Mechanic:</b> {request.mechanic_name}
                </p>
              )}
              {request.mechanic_phone && (
                <p className="text-sm text-slate-600">
                  <b>Phone:</b> {request.mechanic_phone}
                </p>
              )}
              {request.mechanic_latitude != null && (
                <a target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white" href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${request.latitude},${request.longitude};${request.mechanic_latitude},${request.mechanic_longitude}`}>Get driving directions</a>
              )}

              {/* Rating stars after completion */}
              {request.status === "Completed" && !rated && (
                <div className="mt-6 border-t pt-4">
                  <p className="mb-2 text-sm font-semibold text-slate-700">Rate your mechanic:</p>
                  <div className="mb-3 text-2xl">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)} className="mr-1">
                        {n <= rating ? "⭐" : "☆"}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={rateMechanic}
                    disabled={rating === 0}
                    className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                  >
                    Submit rating
                  </button>
                </div>
              )}
              {rated && (
                <p className="mt-4 text-sm text-green-600">✅ Thanks for your rating!</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
