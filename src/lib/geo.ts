import { useSyncExternalStore } from "react"
import type { LatLng, Station } from "../../shared/contract.ts"

/** Blantyre means the whole district (city, Limbe and the villages around), not just the centre. */
export const CENTRE: LatLng = { lat: -15.7861, lng: 35.0058 }
export const ZOOM = 11
export const BOUNDS = { north: -15.55, south: -16.05, east: 35.25, west: 34.85 }

export function distanceKm(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
export const km = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`
export const within = (p: LatLng) => p.lat <= BOUNDS.north && p.lat >= BOUNDS.south && p.lng <= BOUNDS.east && p.lng >= BOUNDS.west

/* Location is asked for only when the driver taps for it. It stays in memory. */
type Loc = { pos: LatLng | null; status: "off" | "asking" | "on" | "denied" }
let loc: Loc = { pos: null, status: "off" }
const listeners = new Set<() => void>()
const set = (next: Loc) => { loc = next; listeners.forEach((l) => l()) }

export function requestLocation() {
  if (!("geolocation" in navigator)) return set({ pos: null, status: "denied" })
  set({ ...loc, status: "asking" })
  navigator.geolocation.getCurrentPosition(
    (p) => set({ pos: { lat: p.coords.latitude, lng: p.coords.longitude }, status: "on" }),
    () => set({ pos: null, status: "denied" }),
    { timeout: 10_000, maximumAge: 60_000 },
  )
}
export const useLocation = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => loc)

export type Placed = Station & { km: number; away: string }
/** Adds distance from the driver, or from the city centre while location is off. */
export function place(stations: Station[], from: LatLng | null): Placed[] {
  return stations.map((s) => {
    const d = distanceKm(from ?? CENTRE, s)
    return { ...s, km: d, away: `${km(d)} ${from ? "away" : "from centre"}` }
  })
}

/** The first `metres` of a line, for drawing how far a queue reaches. */
export function slicePath(path: LatLng[], metres: number): LatLng[] {
  const out = [path[0]]
  let left = metres
  for (let i = 1; i < path.length && left > 0; i++) {
    const d = distanceKm(path[i - 1], path[i]) * 1000
    const f = Math.min(1, left / d)
    out.push({ lat: path[i - 1].lat + (path[i].lat - path[i - 1].lat) * f, lng: path[i - 1].lng + (path[i].lng - path[i - 1].lng) * f })
    left -= d
  }
  return out
}
