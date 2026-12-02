/* The only file that talks to the backend. Shapes: shared/contract.ts. */
import { useCallback, useEffect, useSyncExternalStore } from "react"
import type { DriverReport, LatLng, Snapshot, StatusPost } from "../../shared/contract.ts"
import { loadStations, PlacesError } from "./places"
import { useRoute } from "./router"

const BASE = import.meta.env.VITE_API_URL || "/api/v1"
const CACHE = "fuelwise:last-known:v2"
const POLL_MS = 30_000

let inline: Promise<(r: Request) => Promise<Response>> | undefined

/* The in-page demo API remembers posts on this device, so they survive a reload. */
const DEMO = "fuelwise:demo-api"
const loadDemo = () => { try { return JSON.parse(localStorage.getItem(DEMO) ?? "null") } catch { return null } }
const saveDemo = (state: unknown) => { try { localStorage.setItem(DEMO, JSON.stringify(state)) } catch { /* storage can be unavailable */ } }

/** The stations are Google's. The API only adds what a station manager has posted about them. */
const STATUS_FIELDS = ["status", "updatedMin", "fuels", "pumps", "rationLitres", "chance", "queue", "nextDelivery", "lastDelivery"] as const
function combine(api: Snapshot, real: Snapshot["stations"]): Snapshot {
  const posted = new Map(api.stations.map((s) => [s.id, s]))
  const stations = real.map((r) => {
    const p = posted.get(r.id)
    if (!p) return r
    const merged: Record<string, unknown> = { ...r }
    for (const k of STATUS_FIELDS) merged[k] = p[k]
    return merged as typeof r
  })
  return { ...api, stations }
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const init: RequestInit = { method, body: body === undefined ? undefined : JSON.stringify(body), headers: body === undefined ? undefined : { "content-type": "application/json" } }
  let res: Response
  if (!import.meta.env.VITE_API_URL) {
    /* No real server is set (Vercel, single-file preview, any static host), so the demo API runs in the page.
       Before this, only the local dev server answered /api/v1, which is why a deployed site said
       "Couldn't load stations". */
    inline ??= import("../../mock/handler.ts").then((m) => m.createMockApi({ persist: { load: loadDemo, save: saveDemo } }))
    res = await (await inline)(new Request(`http://mock/api/v1${path}`, init))
  } else {
    res = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(10_000) })
  }
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json() as Promise<T>
}

type Store = { data: Snapshot | null; failed: boolean; stale: boolean; reason: string | null }
let store: Store = { data: null, failed: false, stale: false, reason: null }
const listeners = new Set<() => void>()
const set = (next: Partial<Store>) => { store = { ...store, ...next }; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

const save = (data: Snapshot) => {
  set({ data, failed: false, stale: false, reason: null })
  try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch { /* storage can be unavailable */ }
}

/** Newest request wins, so a slow poll cannot overwrite a fresher post. */
let sequence = 0
export async function refresh() {
  const mine = ++sequence
  try {
    const [api, real] = await Promise.all([request<Snapshot>("/snapshot"), loadStations()])
    if (mine === sequence) save(combine(api, real))
  } catch (e) {
    if (mine !== sequence) return
    const reason = e instanceof PlacesError ? e.message : null
    let cached: Snapshot | null = store.data
    try { cached ??= JSON.parse(localStorage.getItem(CACHE) ?? "null") } catch { /* ignore bad cache */ }
    set(cached?.stations?.length ? { data: cached, stale: true, failed: false, reason } : { failed: true, reason })
  }
}

async function write(path: string, method: string, body?: unknown) {
  const [api, real] = await Promise.all([request<Snapshot>(path, method, body), loadStations()])
  sequence++
  save(combine(api, real))
}
export const postStatus = (id: string, post: StatusPost) => write(`/stations/${id}/status`, "POST", { ...post, name: store.data?.stations.find((s) => s.id === id)?.name })
export const postDelivery = (id: string) => write(`/stations/${id}/delivery`, "POST", {})
export const setPump = (id: string, pump: string, open: boolean) => write(`/stations/${id}/pumps/${pump}`, "PATCH", { open })
export const sendReport = (report: DriverReport) => request<{ ok: boolean }>("/reports", "POST", report)

export type ViewState = "ready" | "loading" | "empty" | "error" | "noperm"
let polling = 0

/** One hook for every screen. `?state=` forces a state for review. */
export function useSnapshot() {
  const forced = useRoute().query.get("state") as ViewState | null
  const { data, failed, stale, reason } = useSyncExternalStore(subscribe, () => store)

  useEffect(() => {
    void refresh()
    const tick = () => { if (document.visibilityState === "visible") void refresh() }
    if (polling++ === 0) pollTimer = window.setInterval(tick, POLL_MS)
    return () => { if (--polling === 0) window.clearInterval(pollTimer) }
  }, [])

  const retry = useCallback(() => { set({ failed: false, reason: null }); return refresh() }, [])
  const state: ViewState = forced ?? (failed ? "error" : !data ? "loading" : data.stations.length === 0 ? "empty" : "ready")
  return { state, data, stale, retry, reason }
}
let pollTimer = 0

export const directionsUrl = (s: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=driving`
