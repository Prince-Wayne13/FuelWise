/* The list of stations comes from Google Places (the fuel stations on Google Maps), across the whole Blantyre district.
   Nothing here is typed in by hand. The answer is kept on the device for 12 hours so each visit does not cost a new search. */
import type { Station } from "../../shared/contract.ts"
import { mapsConfig } from "../map/loader"
import { BOUNDS, distanceKm } from "./geo"

export class PlacesError extends Error {}

const CACHE = "fuelwise:places:v3"
const FRESH_MS = 12 * 3600_000
const PAGE = 20
const MAX_PAGES = 3 // Google gives at most 60 results per search
const MAX_SPLIT = 4
/** A box that returns this many is cut into four and searched again, because Google may be holding results back. */
const SPLIT_AT = 40
/* Google files some stations under another category (a shop, a service point) and names them only by brand, such as
   "Poly Total". So the search runs by the words people use AND by each fuel brand, with no category rule on the brand searches. */
const BRANDS = ["puma", "total", "engen", "petroda", "meru", "gapco", "moil", "mera", "oryx", "astrol", "shell", "caltex"]
const QUERIES: { text: string; typed: boolean }[] = [
  { text: "petrol station", typed: true }, { text: "fuel station", typed: true }, { text: "gas station diesel", typed: true },
  { text: "petrol station", typed: false }, { text: "filling station", typed: false }, { text: "petroleum energy fuel", typed: false },
  ...["Puma Energy", "Total", "TotalEnergies", "Engen", "Petroda", "Mount Meru", "Gapco", "Moil", "Mera", "Oryx", "Astrol"].map((text) => ({ text, typed: false })),
]

type Rect = { south: number; west: number; north: number; east: number }
type Raw = {
  id: string
  displayName?: { text?: string }
  location?: { latitude: number; longitude: number }
  shortFormattedAddress?: string
  businessStatus?: string
  types?: string[]
  primaryType?: string
  regularOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] }
}

const FIELDS = ["places.id", "places.displayName", "places.location", "places.shortFormattedAddress", "places.businessStatus", "places.types", "places.primaryType", "places.regularOpeningHours", "nextPageToken"].join(",")

async function search(query: { text: string; typed: boolean }, rect: Rect, key: string, pageToken?: string): Promise<{ places: Raw[]; next?: string }> {
  let res: Response
  try {
    res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
      body: JSON.stringify({
        textQuery: query.text, ...(query.typed ? { includedType: "gas_station", strictTypeFiltering: true } : {}), regionCode: "MW", languageCode: "en",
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
async function searchBox(query: { text: string; typed: boolean }, rect: Rect, key: string, depth: number, found: Map<string, Raw>): Promise<void> {
  let token: string | undefined
  let count = 0
  for (let page = 0; page < MAX_PAGES; page++) {
    const { places, next } = await search(query, rect, key, token)
    for (const p of places) found.set(p.id, p)
    count += places.length
    token = next
    if (!token) break
  }
  if (count >= SPLIT_AT && depth < MAX_SPLIT) {
    const midLat = (rect.north + rect.south) / 2, midLng = (rect.east + rect.west) / 2
    await Promise.all([
      { south: midLat, north: rect.north, west: rect.west, east: midLng }, { south: midLat, north: rect.north, west: midLng, east: rect.east },
      { south: rect.south, north: midLat, west: rect.west, east: midLng }, { south: rect.south, north: midLat, west: midLng, east: rect.east },
    ].map((r) => searchBox(query, r, key, depth + 1, found)))
  }
}

/** Google lists weekdays Monday first. Show today's line without the day name. */
function todayHours(days: string[] | undefined): string {
  const line = days?.[(new Date().getDay() + 6) % 7]
  return line ? line.slice(line.indexOf(":") + 1).trim() : "Not listed on Google"
}

export const toStation = (p: Raw): Station => ({
  id: p.id,
  name: p.displayName!.text!.trim(),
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

const brandOf = (name: string) => BRANDS.find((b) => name.toLowerCase().includes(b))
/** Not a fuel station, even if the name holds a brand word ("Mera Hardware", "Total Wine"). */
const NOT_FUEL = ["restaurant", "lodging", "school", "hospital", "bank", "church", "clothing_store", "hardware_store", "pharmacy", "cafe", "bar", "store_hardware", "doctor", "university", "lawyer"]
/** A fuel station is anything Google types as one, or something named after a fuel brand that is not clearly another kind of place. */
const isFuel = (p: Raw) => {
  if (p.primaryType === "gas_station" || p.types?.includes("gas_station")) return true
  const n = p.displayName?.text ?? ""
  return !!brandOf(n) && !p.types?.some((t) => NOT_FUEL.includes(t)) && !NOT_FUEL.includes(p.primaryType ?? "")
}

/** "Petrol station" or "Fuel pump" on their own are Google placeholders, not names a driver would know. */
const GENERIC = /^(?:(?:petrol|fuel|gas|filling|service|diesel)\s*)?(?:station|pump)s?$|^(?:petrol|fuel|gas|filling|service|diesel)$/i
const hasName = (p: Raw) => { const n = p.displayName?.text?.trim(); return !!n && n.length > 1 && !GENERIC.test(n) }

const WORDS = /\b(petrol|fuel|gas|filling|service|station|pump|pumps|the|ltd|limited|malawi)\b/g
const tokens = (name: string) => name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(WORDS, " ").split(/\s+/).filter((t) => t.length > 1)

/** Google sometimes lists one forecourt twice (for example the shop and the pumps). Two entries that sit almost on top of
    each other, or close together with the same brand, are one station. The one with opening hours is kept. */
export function onePerStation(list: Station[]): Station[] {
  const kept: Station[] = []
  for (const s of list) {
    const twin = kept.findIndex((k) => {
      const m = distanceKm(k, s) * 1000
      if (m < 25) return true
      if (m > 120) return false
      /* Two different brands are never one station ("Chichiri Total" beside "Chichiri Puma"). */
      const ba = brandOf(k.name), bb = brandOf(s.name)
      if (ba && bb) return ba === bb && m < 80
      /* Otherwise: same first word, or one name wholly inside the other. A shared place name alone is not enough. */
      const a = tokens(k.name), b = tokens(s.name)
      if (!a.length || !b.length) return false
      const inside = (x: string[], y: string[]) => x.every((t) => y.includes(t))
      return a[0] === b[0] || inside(a, b) || inside(b, a)
    })
    if (twin < 0) kept.push(s)
    else if (kept[twin].openNow === null && s.openNow !== null) kept[twin] = s
  }
  return kept
}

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
    await Promise.all(QUERIES.map((q) => searchBox(q, BOUNDS, config.key, 0, found)))
    const stations = onePerStation(
      [...found.values()]
        .filter((p) => p.location && p.businessStatus !== "CLOSED_PERMANENTLY" && hasName(p) && isFuel(p))
        .map(toStation).filter(inside)
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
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
