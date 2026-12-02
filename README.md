# Fuelwise v0.4 (first look, minimal)

Pages: Landing, Find fuel, Station, Post status (manager), Map. Consent, Alerts and Me are not built yet.

    npm install
    npm run dev        # app + mock API at /api/v1
    npm run build:preview   # one-file HTML

Map: copy `.env.example` to `.env` and set `VITE_GOOGLE_MAPS_API_KEY` (enable Maps JavaScript, Places (New), Routes; restrict by referrer and API; set quota and budget). Without a key a plain grid map is shown. Setup notes are in `docs/MAPS.md`. All prices and stations are demo data from the mock API.
