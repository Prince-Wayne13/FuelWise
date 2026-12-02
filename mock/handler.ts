/* Mock backend as one function: Request in, Response out.
   Runs behind Vite (dev, preview), as a stand-alone server, or inside the page. */
import { FUELS, LIMITS, STATUSES, type DriverReport, type PumpPatch, type Snapshot, type Station, type StatusPost } from "../shared/contract.ts"
import { PRICES, seedStations } from "./seed.ts"

export type MockOptions = { now?: () => number; latencyMs?: number }

export function createMockApi({ now = Date.now, latencyMs = 250 }: MockOptions = {}) {
  const started = now()
  let stations = seedStations()
  /** time of the last write per station, so a fresh post reads "0 min ago" */
  const touched = new Map<string, number>()
  let changed = 2
  let alert: Snapshot["alert"] = { stationId: "market", title: "Market Street is now Low", line: "Posted by the station." }

  const minutesSince = (t: number) => Math.floor((now() - t) / 60_000)

  /** Queues drift by a few cars over time so the screen behaves like live data. */
  function live(s: Station, i: number): Station {
    const t = touched.get(s.id)
    const age = t ? minutesSince(t) : s.updatedMin + minutesSince(started)
    const tick = Math.floor((now() - started) / 30_000)
    const drift = tick === 0 || s.queue.cars === null ? 0 : Math.round(Math.sin((tick + i * 3) / 2) * 3)
    return {
      ...s,
      updatedMin: age,
      queue: { ...s.queue, updatedMin: tick === 0 ? s.queue.updatedMin : 0, cars: s.queue.cars === null ? null : Math.max(0, s.queue.cars + drift) },
    }
  }

  function snapshot(): Snapshot {
    const list = stations.map(live)
    return {
      stations: list,
      nearby: { pct: 84, phones: list.reduce((n, s) => n + s.queue.phones, 0), updatedMin: Math.min(...list.map((s) => s.queue.updatedMin)) },
      alert, changedNearby: changed, prices: PRICES, managerStationId: "lakeshore",
    }
  }

  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } })
  const bad = (message: string, status = 400) => json({ error: message }, status)
  const update = (id: string, fn: (s: Station) => Station) => {
    stations = stations.map((s) => (s.id === id ? fn(s) : s))
    touched.set(id, now())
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
      if (!stations.some((s) => s.id === r.stationId)) return bad("Unknown station", 404)
      if (!["yes", "no", "rationed"].includes(r.outcome)) return bad("Unknown outcome")
      return json({ ok: true }, 201)
    }

    const m = path.match(/^\/stations\/([\w-]+)(?:\/(status|delivery|pumps\/([\w-]+)))?$/)
    if (!m) return bad("Not found", 404)
    const [, id, action, pumpId] = m
    const station = stations.find((s) => s.id === id)
    if (!station) return bad("Unknown station", 404)
    if (request.method === "GET" && !action) return json(live(station, stations.indexOf(station)))

    /* A real backend must check that the caller manages this station before any write. */
    if (request.method === "POST" && action === "status") {
      const p = body as StatusPost
      if (!FUELS.includes(p.fuel) || !STATUSES.includes(p.status) || (p.limit !== null && !LIMITS.includes(p.limit))) return bad("Invalid status post")
      changed += 1
      const label = { has: "Has fuel", low: "Low", out: "Out", unknown: "Unknown" }[p.status]
      alert = { stationId: id, title: `${station.name.replace(/ Station$/, "")} is now ${label}`, line: "Posted by the station." }
      return update(id, (s) => {
        const fuels = s.fuels.map((f) => (f.type === p.fuel ? { ...f, status: p.status } : f))
        // station headline: petrol first, since most drivers here queue for it
        const status = fuels.find((f) => f.type === "petrol")!.status
        const pct = p.status === "out" && p.fuel === "petrol" ? 5 : s.chance.pct
        return { ...s, fuels, status, rationLitres: p.limit, chance: { pct, why: [`Station posted “${label}” just now`] } }
      })
    }
    if (request.method === "POST" && action === "delivery") return update(id, (s) => ({ ...s, lastDelivery: { when: "Just now", source: "Station post" } }))
    if (request.method === "PATCH" && pumpId) {
      const p = body as PumpPatch
      if (typeof p.open !== "boolean" || !station.pumps.some((x) => x.id === pumpId)) return bad("Invalid pump change")
      return update(id, (s) => ({ ...s, pumps: s.pumps.map((x) => (x.id === pumpId ? { ...x, open: p.open } : x)) }))
    }
    return bad("Method not allowed", 405)
  }
}
