# Fuelwise v0.5

Pages: Landing, Find fuel, Station, Post status (manager), Map, Alerts, You.
All prices and stations are demo data. Nothing needs a separate server: the demo data runs inside the page, so it works on Vercel or any static host.

    npm install
    npm run dev             # run on your computer
    npm run build           # make the site (the `dist` folder), same as Vercel does
    npm run build:preview   # one-file HTML

Map: the Google key is read from `.env.production` (used by the Vercel build) or `.env` (your computer). Copy `.env.example` to `.env` to set your own. Enable Maps JavaScript, Places (New), Routes; restrict the key to your website; set a budget alert. Without a key a plain grid map is shown. Notes: `docs/MAPS.md`.

Icons: every icon comes from one set (Lucide), listed in `src/components/icons.tsx`.
Loading: the ring and dots in `src/components/loader.tsx`.
Review tool: add `?review` to the address (before the #) to show the screen/state picker.
