# Breakdown Assistant frontend

React/Vite interface using Leaflet and OpenStreetMap. The browser requests location permission; HTTPS is required for location access outside `localhost`.

## Run locally

1. Start the backend at `http://localhost:5000` following `../server/README.md`.
2. Run `npm install` in this directory.
3. Run `npm run dev`, then open `http://localhost:5173`.
4. Run `npm run build` to create a production bundle in `dist`.

## User journeys

Drivers allow location access, choose an online mechanic by clicking a workshop marker, describe the breakdown, and submit the request. When the selected mechanic accepts it, the request panel shows their contact details and a **Get driving directions** link, which opens OpenStreetMap routing.

Mechanics must save a workshop pin and be approved by an administrator before going online. The current mechanic page still needs a dedicated profile/map-edit screen wired to `PUT /api/mechanic/profile`; until that UI is added, the endpoint can be tested with Postman.

The admin dashboard presents users and requests. The API supports approve/disable actions; adding explicit admin buttons and a subscription/payment section is the next UI task.

## Configuration and production notes

`src/api.js` currently targets `http://localhost:5000/api`. Change this to an environment variable such as `VITE_API_URL` when deploying. OpenStreetMap tiles are free but must be used according to their tile usage policy; use a suitable tile provider or cache for large traffic.
