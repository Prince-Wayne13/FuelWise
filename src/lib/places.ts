/* The list of stations comes from Google Places (the fuel stations on Google Maps), across the whole Blantyre district.
   Nothing here is typed in by hand. The answer is kept on the device for 12 hours so each visit does not cost a new search. */
import type { Station } from "../../shared/contract.ts"
import { mapsConfig } from "../map/loader"
import { BOUNDS } from "./geo"

export class PlacesError extends Error {}

const CACHE = "fuelwise:places:v1"
const FRESH_MS = 12 * 3600_000
const PAGE = 20
const MAX_PAGES = 3 // Google gives at most 60 results per search
const MAX_SPLIT = 3

type Rect = { south: number; west: number; north: number; east: number }
type Raw = {
  id: string
  displayName?: { text?: string }
  location?: { latitude: number; longitude: number }
  shortFormattedAddress?: string
  businessStatus?: string
  regularOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] }
}

const FIELDS = ["places.id", "places.displayName", "places.location", "places.shortFormattedAddress", "places.businessStatus", "places.regularOpeningHours", "nextPageToken"].join(",")

async function search(rect: Rect, key: string, pageToken?: string): Promise<{ places: Raw[]; next?: string }> {
  let res: Response
  try {
    res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
      body: JSON.stringify({
        textQuery: "petrol station", includedType: "gas_station", strictTypeFiltering: true, regionCode: "MW", languageCode: "en",
        pageSize: PAGE, pageToken,
        locationRestriction: { rectangle: { low: { latitude: rect.south, longitude: rect.west }, high: { latitude: rect.north, longitude: rect.east } } },
      }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new PlacesError("Couldn’t reach Google. Check your connection.")
  }
  if (res.status === 403 || res.status === 400 || res.status === 401) {
    throw new PlacesError("Google refused the map key. Turn on Places API (New) and allow this website in the key’s settings.")
  }
  if (!res.ok) throw new PlacesError(`Google could not list stations (${res.status}). Try again soon.`)
  const body = (await res.json()) as { places?: Raw[]; nextPageToken?: string }
  return { places: body.places ?? [], next: body.nextPageToken }
}

/** Searches one box. A box that fills up (60 results) is cut into four and each part is searched again. */
async function searchBox(rect: Rect, key: string, depth: number, found: Map<string, Raw>): Promise<void> {
  let token: string | undefined
  let count = 0
  for (let page = 0; page < MAX_PAGES; page++) {
    const { places, next } = await search(rect, key, token)
    for (const p of places) found.set(p.id, p)
    count += places.length
    token = next
    if (!token) break
  }
  if (count >= PAGE * MAX_PAGES && depth < MAX_SPLIT) {
    const midLat = (rect.north + rect.south) / 2, midLng = (rect.east + rect.west) / 2
    await Promise.all([
      { south: midLat, north: rect.north, west: rect.west, east: midLng }, { south: midLat, north: rect.north, west: midLng, east: rect.east },
      { south: rect.south, north: midLat, west: rect.west, east: midLng }, { south: rect.south, north: midLat, west: midLng, east: rect.east },
    ].map((r) => searchBox(r, key, depth + 1, found)))
  }
}

/** Google lists weekdays Monday first. Show today's line without the day name. */
function todayHours(days: string[] | undefined): string {
  const line = days?.[(new Date().getDay() + 6) % 7]
  return line ? line.slice(line.indexOf(":") + 1).trim() : "Not listed on Google"
}

export const toStation = (p: Raw): Station => ({
  id: p.id,
  name: p.displayName?.text ?? "Fuel station",
  area: p.shortFormattedAddress ?? "Blantyre district",
  lat: p.location!.latitude, lng: p.location!.longitude,
  /* Google knows where a station is, not whether it has fuel. Until its manager posts, it stays unknown. */
  status: "unknown", updatedMin: -1,
  fuels: [{ type: "petrol", status: "unknown" }, { type: "diesel", status: "unknown" }],
  pumps: [],
  queue: { cars: null, waitMin: null, phones: 0, updatedMin: 0, road: "", corridor: [] },
  chance: { pct: null, why: ["No station post yet", "Too few phones nearby"] },
  nextDelivery: null, lastDelivery: null, rationLitres: null,
  hours: todayHours(p.regularOpeningHours?.weekdayDescriptions),
  openNow: p.regularOpeningHours?.openNow ?? null,
  busyHint: "Not enough reports yet",
})

const inside = (s: Station) => s.lat <= BOUNDS.north && s.lat >= BOUNDS.south && s.lng <= BOUNDS.east && s.lng >= BOUNDS.west

function readCache(): { at: number; key: string; stations: Station[] } | null {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE) ?? "null")
    return v && Array.isArray(v.stations) && typeof v.at === "number" ? v : null
  } catch { return null }
}

let pending: Promise<Station[]> | undefined

/** The stations of the district. Reuses a fresh saved copy; falls back to an old copy if Google cannot be reached. */
export function loadStations(): Promise<Station[]> {
  if (pending) return pending
  const config = mapsConfig()
  const cached = readCache()
  if (!config) {
    if (cached?.stations.length) return Promise.resolve(cached.stations)
    return Promise.reject(new PlacesError("Stations come from Google Maps. Open the Map page and choose Connect to add a key."))
  }
  if (cached && cached.key === config.key.slice(-6) && Date.now() - cached.at < FRESH_MS && cached.stations.length) return Promise.resolve(cached.stations)

  pending = (async () => {
    const found = new Map<string, Raw>()
    await searchBox(BOUNDS, config.key, 0, found)
    const stations = [...found.values()]
      .filter((p) => p.location && p.businessStatus !== "CLOSED_PERMANENTLY")
      .map(toStation).filter(inside)
      .sort((a, b) => a.name.localeCompare(b.name))
    if (!stations.length) throw new PlacesError("Google found no fuel stations in the district.")
    try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), key: config.key.slice(-6), stations })) } catch { /* storage can be unavailable */ }
    return stations
  })().catch((e) => {
    pending = undefined // let the next try ask again
    if (cached?.stations.length) return cached.stations
    throw e
  })
  return pending
}
