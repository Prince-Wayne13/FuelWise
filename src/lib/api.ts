/* The only file that talks to the backend. Shapes: shared/contract.ts. */
import { useCallback, useEffect, useSyncExternalStore } from "react"
import type { DriverReport, LatLng, Snapshot, StatusPost } from "../../shared/contract.ts"
import { useRoute } from "./router"

const BASE = import.meta.env.VITE_API_URL || "/api/v1"
const CACHE = "fuelwise:last-known"
const POLL_MS = 30_000

let inline: Promise<(r: Request) => Promise<Response>> | undefined

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const init: RequestInit = { method, body: body === undefined ? undefined : JSON.stringify(body), headers: body === undefined ? undefined : { "content-type": "application/json" } }
  let res: Response
  if (!import.meta.env.VITE_API_URL) {
    /* No real server is set (Vercel, single-file preview, any static host), so the demo API runs in the page.
       Before this, only the local dev server answered /api/v1, which is why a deployed site said
       "Couldn't load stations". */
    inline ??= import("../../mock/handler.ts").then((m) => m.createMockApi())
    res = await (await inline)(new Request(`http://mock/api/v1${path}`, init))
  } else {
    res = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(10_000) })
  }
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json() as Promise<T>
}

type Store = { data: Snapshot | null; failed: boolean; stale: boolean }
let store: Store = { data: null, failed: false, stale: false }
const listeners = new Set<() => void>()
const set = (next: Partial<Store>) => { store = { ...store, ...next }; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

const save = (data: Snapshot) => {
  set({ data, failed: false, stale: false })
  try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch { /* storage can be unavailable */ }
}

/** Newest request wins, so a slow poll cannot overwrite a fresher post. */
let sequence = 0
export async function refresh() {
  const mine = ++sequence
  try {
    const data = await request<Snapshot>("/snapshot")
    if (mine === sequence) save(data)
  } catch {
    if (mine !== sequence) return
    let cached: Snapshot | null = store.data
    try { cached ??= JSON.parse(localStorage.getItem(CACHE) ?? "null") } catch { /* ignore bad cache */ }
    set(cached?.stations ? { data: cached, stale: true, failed: false } : { failed: true })
  }
}

async function write(path: string, method: string, body?: unknown) {
  const data = await request<Snapshot>(path, method, body)
  sequence++
  save(data)
}
export const postStatus = (id: string, post: StatusPost) => write(`/stations/${id}/status`, "POST", post)
export const postDelivery = (id: string) => write(`/stations/${id}/delivery`, "POST", {})
export const setPump = (id: string, pump: string, open: boolean) => write(`/stations/${id}/pumps/${pump}`, "PATCH", { open })
export const sendReport = (report: DriverReport) => request<{ ok: boolean }>("/reports", "POST", report)

export type ViewState = "ready" | "loading" | "empty" | "error" | "noperm"
let polling = 0

/** One hook for every screen. `?state=` forces a state for review. */
export function useSnapshot() {
  const forced = useRoute().query.get("state") as ViewState | null
  const { data, failed, stale } = useSyncExternalStore(subscribe, () => store)

  useEffect(() => {
    void refresh()
    const tick = () => { if (document.visibilityState === "visible") void refresh() }
    if (polling++ === 0) pollTimer = window.setInterval(tick, POLL_MS)
    return () => { if (--polling === 0) window.clearInterval(pollTimer) }
  }, [])

  const retry = useCallback(() => { set({ failed: false }); return refresh() }, [])
  const state: ViewState = forced ?? (failed ? "error" : !data ? "loading" : data.stations.length === 0 ? "empty" : "ready")
  return { state, data, stale, retry }
}
let pollTimer = 0

export const directionsUrl = (s: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=driving`
