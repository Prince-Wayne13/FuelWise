/* Mock backend as one function: Request in, Response out.
   Runs behind Vite (dev, preview), as a stand-alone server, or inside the page. */
import { FUELS, LIMITS, STATUSES, type DriverReport, type PumpPatch, type Snapshot, type Station, type StatusPost } from "../shared/contract.ts"
import { blankStation, PRICES } from "./seed.ts"

/** Lets the in-page demo keep posts between visits. The stand-alone server leaves it out. */
export type Persist = { load: () => State | null; save: (s: State) => void }
export type State = { stations: Station[]; touched: [string, number][]; changed: number; alert: Snapshot["alert"] }
export type MockOptions = { now?: () => number; latencyMs?: number; persist?: Persist }

export function createMockApi({ now = Date.now, latencyMs = 250, persist }: MockOptions = {}) {
  const saved = persist?.load() ?? null
  /* Only stations that have had a post live here. The list of real stations comes from Google Places. */
  let stations: Station[] = saved?.stations ?? []
  /** time of the last write per station, so a fresh post reads "0 min ago" */
  const touched = new Map<string, number>(saved?.touched ?? [])
  let changed = saved?.changed ?? 0
  let alert: Snapshot["alert"] = saved?.alert ?? null
  const keep = () => persist?.save({ stations, touched: [...touched], changed, alert })

  const minutesSince = (t: number) => Math.floor((now() - t) / 60_000)

  function live(s: Station): Station {
    const t = touched.get(s.id)
    return { ...s, updatedMin: t ? minutesSince(t) : s.updatedMin }
  }

  function snapshot(): Snapshot {
    return {
      stations: stations.map(live),
      nearby: { pct: null, phones: 0, updatedMin: 0 },
      alert, changedNearby: changed, prices: PRICES, managerStationId: null,
    }
  }

  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } })
  const bad = (message: string, status = 400) => json({ error: message }, status)
  /** Applies a change. A station seen for the first time is added only when its write is valid. */
  const update = (base: Station, fn: (s: Station) => Station) => {
    stations = stations.some((s) => s.id === base.id) ? stations.map((s) => (s.id === base.id ? fn(s) : s)) : [...stations, fn(base)]
    touched.set(base.id, now())
    keep()
    return json(snapshot())
  }

  return async function handle(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url)
    const path = pathname.replace(/^.*\/api\/v1/, "")
    if (latencyMs) await new Promise((r) => setTimeout(r, latencyMs))

    if (request.method === "GET" && path === "/snapshot") return json(snapshot())

    let body: unknown = null
    if (request.method !== "GET") {
      const text = await request.text()
      try { body = text ? JSON.parse(text) : {} } catch { return bad("Body must be JSON") }
      if (typeof body !== "object" || body === null) return bad("Body must be an object")
    }

    if (request.method === "POST" && path === "/reports") {
      const r = body as DriverReport
      if (typeof r.stationId !== "string" || !/^[\w-]+$/.test(r.stationId)) return bad("Unknown station", 404)
      if (!["yes", "no", "rationed"].includes(r.outcome)) return bad("Unknown outcome")
      return json({ ok: true }, 201)
    }

    const m = path.match(/^\/stations\/([\w-]+)(?:\/(status|delivery|pumps\/([\w-]+)))?$/)
    if (!m) return bad("Not found", 404)
    const [, id, action, pumpId] = m
    if (request.method === "GET" && !action) {
      const known = stations.find((s) => s.id === id)
      return known ? json(live(known)) : bad("Unknown station", 404)
    }
    /* A real backend must tie the id to a station that exists. Here a station is made the first time it is written to. */
    const named = (body as { name?: unknown } | null)?.name
    const station = stations.find((s) => s.id === id) ?? blankStation(id, typeof named === "string" ? named.slice(0, 80) : "This station")

    /* A real backend must check that the caller manages this station before any write. */
    if (request.method === "POST" && action === "status") {
      const p = body as StatusPost
      if (!FUELS.includes(p.fuel) || !STATUSES.includes(p.status) || (p.limit !== null && !LIMITS.includes(p.limit))) return bad("Invalid status post")
      changed += 1
      const label = { has: "Has fuel", low: "Low", out: "Out", unknown: "Unknown" }[p.status]
      alert = { stationId: id, title: `${station.name.replace(/ Station$/, "")} is now ${label}`, line: "Posted by the station." }
      return update(station, (s) => {
        const fuels = s.fuels.map((f) => (f.type === p.fuel ? { ...f, status: p.status } : f))
        // station headline: petrol first, since most drivers here queue for it
        const status = fuels.find((f) => f.type === "petrol")!.status
        const pct = p.status === "out" && p.fuel === "petrol" ? 5 : s.chance.pct
        return { ...s, fuels, status, rationLitres: p.limit, chance: { pct, why: [`Station posted “${label}” just now`] } }
      })
    }
    if (request.method === "POST" && action === "delivery") return update(station, (s) => ({ ...s, lastDelivery: { when: "Just now", source: "Station post" } }))
    if (request.method === "PATCH" && pumpId) {
      const p = body as PumpPatch
      if (typeof p.open !== "boolean" || !station.pumps.some((x) => x.id === pumpId)) return bad("Invalid pump change")
      return update(station, (s) => ({ ...s, pumps: s.pumps.map((x) => (x.id === pumpId ? { ...x, open: p.open } : x)) }))
    }
    return bad("Method not allowed", 405)
  }
}
