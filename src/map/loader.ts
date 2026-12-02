/* Google Maps loading. The key comes from the environment, or (for trying the preview)
   from this browser, pasted by the person. Nothing is built into the code. */
import { importLibrary, setOptions } from "@googlemaps/js-api-loader"

export type MapsConfig = { key: string; mapId: string; from: "env" | "device" }
const STORE = "fuelwise:maps"
/** Google's test ID. It allows Advanced Markers but carries no custom style. */
const TEST_MAP_ID = "DEMO_MAP_ID"

export function mapsConfig(): MapsConfig | null {
  const env = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
  if (env) return { key: env, mapId: import.meta.env.VITE_GOOGLE_MAP_ID || TEST_MAP_ID, from: "env" }
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null")
    if (typeof saved?.key === "string" && saved.key) return { key: saved.key, mapId: saved.mapId || TEST_MAP_ID, from: "device" }
  } catch { /* storage can be unavailable */ }
  return null
}
export const saveConfig = (key: string, mapId: string) => localStorage.setItem(STORE, JSON.stringify({ key, mapId }))
export const clearConfig = () => localStorage.removeItem(STORE)

export type MapsFailure = "network" | "key"
let rejected = false
const authListeners = new Set<() => void>()

let loading: Promise<{ maps: google.maps.MapsLibrary; marker: google.maps.MarkerLibrary }> | undefined
export function loadGoogle(config: MapsConfig) {
  if (!loading) {
    /* Google calls this global when it refuses the key (wrong key, referrer or API not enabled). */
    ;(window as unknown as { gm_authFailure: () => void }).gm_authFailure = () => { rejected = true; authListeners.forEach((l) => l()) }
    setOptions({ key: config.key, v: "weekly", mapIds: [config.mapId], region: "MW", language: "en" })
    loading = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 12_000)
      Promise.all([importLibrary("maps"), importLibrary("marker")]).then(
        ([maps, marker]) => { clearTimeout(timer); resolve({ maps, marker }) },
        (e) => { clearTimeout(timer); reject(e) },
      )
    })
  }
  return loading
}
export function onKeyRejected(l: () => void) {
  if (rejected) l()
  authListeners.add(l)
  return () => { authListeners.delete(l) }
}
export const lib = importLibrary
