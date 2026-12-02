# Google Maps setup

1. Google Cloud console: create a project, turn on **Maps JavaScript API**, **Places API (New)**, **Routes API**.
2. Create an API key. Restrict it by **website referrer** (your domain, plus http://localhost:5173/* for testing) and by those three APIs.
3. Set a **quota** and a **budget alert**. Routes and Places calls are billed. The app asks for a route only when a station is chosen, and searches only after 3 typed letters.
4. Optional: Map Styles, create a style, import docs/map-style.json, publish it, make a Map ID, set VITE_GOOGLE_MAP_ID.
5. Put the key in .env as VITE_GOOGLE_MAPS_API_KEY. Or paste it in the Connect dialog on the Map page (saved in that browser only).

The Map page keeps Google's logo and attribution visible. Do not hide them.
