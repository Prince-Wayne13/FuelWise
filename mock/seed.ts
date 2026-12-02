/* DEMO DATA. Station names, positions, statuses, queues and prices are invented.
   Positions are plausible spots around Blantyre and Limbe, not real forecourts. */
import type { FuelType, LatLng, Station, Status } from "../shared/contract.ts"

type Seed = {
  id: string; name: string; area: string; at: [number, number]; status: Status; updated: number
  diesel?: Status; cars: number | null; phones: number; pct: number | null; road: string
  /** direction of the queue from the pump, in degrees (0 = north) */
  heading: number; limit?: number; open?: boolean; why: string[]
  next?: [string, string]; last?: [string, string]
}

const SEEDS: Seed[] = [
  { id: "lakeshore", name: "Lakeshore Road Station", area: "Blantyre", at: [-15.7792, 35.0121], status: "has", updated: 12, diesel: "has", cars: 18, phones: 23, pct: 82, road: "Lakeshore Road, northbound", heading: 20, limit: 30,
    why: ["Station posted “Has fuel” recently", "Queue is moving steadily", "4 of 5 recent drivers got fuel"], next: ["Thursday morning", "Station post"], last: ["Today, 05:40", "Station post"] },
  { id: "market", name: "Market Street Station", area: "Blantyre", at: [-15.7901, 34.9987], status: "low", updated: 4, diesel: "out", cars: 34, phones: 11, pct: 48, road: "Market Street, from the roundabout", heading: 255, limit: 20,
    why: ["Station posted “Low” recently", "Queue is long for the stock last posted", "2 of 4 recent drivers got fuel"], last: ["Sunday, 14:10", "Driver report"] },
  { id: "ginnery", name: "Ginnery Corner Station", area: "Ginnery Corner", at: [-15.7984, 35.0233], status: "unknown", updated: 47, cars: 6, phones: 2, pct: null, road: "Approach from the east", heading: 95,
    why: ["No recent station post", "Too few phones nearby"] },
  { id: "limbe", name: "Limbe Market Station", area: "Limbe", at: [-15.8137, 35.0541], status: "out", updated: 22, diesel: "out", cars: 9, phones: 7, pct: 8, road: "Main road, westbound", heading: 285, open: false,
    why: ["Station posted “Out”", "No delivery reported today"], next: ["Tomorrow, time not confirmed", "Station post"], last: ["Saturday, 09:00", "Station post"] },
  { id: "naperi", name: "Naperi Junction Station", area: "Naperi", at: [-15.8032, 35.0098], status: "has", updated: 8, diesel: "low", cars: 27, phones: 19, pct: 74, road: "Junction approach, southbound", heading: 195,
    why: ["Station posted “Has fuel” recently", "Delivery reported this morning"], last: ["Today, 07:15", "Driver report"] },
  { id: "chichiri", name: "Chichiri Hill Station", area: "Chichiri", at: [-15.8006, 35.0312], status: "has", updated: 16, diesel: "has", cars: 41, phones: 31, pct: 69, road: "Hill road, eastbound", heading: 70, limit: 20,
    why: ["Station posted “Has fuel” recently", "Long queue may use up today’s stock"], next: ["Friday", "Station post"], last: ["Yesterday, 18:30", "Station post"] },
  { id: "ndirande", name: "Ndirande Gate Station", area: "Ndirande", at: [-15.7668, 35.0352], status: "low", updated: 19, diesel: "low", cars: 22, phones: 9, pct: 41, road: "Gate road, northbound", heading: 340, limit: 20,
    why: ["Station posted “Low”", "1 of 3 recent drivers got fuel"], last: ["Monday, 11:00", "Station post"] },
  { id: "chitawira", name: "Chitawira Station", area: "Chitawira", at: [-15.8091, 35.0171], status: "unknown", updated: 96, cars: null, phones: 0, pct: null, road: "Approach from the west", heading: 265,
    why: ["No station post for over an hour", "No phones counted nearby"] },
  { id: "kanjedza", name: "Kanjedza Road Station", area: "Kanjedza", at: [-15.8109, 35.0432], status: "has", updated: 5, diesel: "out", cars: 12, phones: 16, pct: 88, road: "Kanjedza Road, southbound", heading: 170,
    why: ["Station posted “Has fuel” recently", "Short, moving queue", "5 of 5 recent drivers got fuel"], last: ["Today, 11:05", "Station post"] },
  { id: "soche", name: "Soche East Station", area: "Soche", at: [-15.8227, 35.0262], status: "out", updated: 55, diesel: "has", cars: 3, phones: 6, pct: 12, road: "Approach from the south", heading: 200,
    why: ["Petrol posted “Out”", "Diesel only"], next: ["Not confirmed", "Station post"] },
  { id: "makata", name: "Makata Road Station", area: "Makata", at: [-15.7942, 35.0017], status: "low", updated: 27, diesel: "has", cars: 15, phones: 13, pct: 55, road: "Makata Road, westbound", heading: 280,
    why: ["Station posted “Low”", "Queue is short"], last: ["Yesterday, 16:00", "Station post"] },
  { id: "maselema", name: "Maselema Station", area: "Maselema", at: [-15.8071, 35.0388], status: "has", updated: 33, diesel: "has", cars: 24, phones: 4, pct: 66, road: "Approach from the north", heading: 10,
    why: ["Station posted “Has fuel”", "Only 4 phones nearby"], last: ["Today, 06:20", "Station post"] },
]

/** A gently bending line that starts at the pump and runs along the approach. */
function corridor([lat, lng]: [number, number], heading: number): LatLng[] {
  const out: LatLng[] = [{ lat, lng }]
  let a = lat, b = lng
  for (const [metres, turn] of [[90, 0], [90, 8], [90, -6], [100, 12]]) {
    const r = ((heading + turn) * Math.PI) / 180
    a += (Math.cos(r) * metres) / 111_320
    b += (Math.sin(r) * metres) / (111_320 * Math.cos((lat * Math.PI) / 180))
    out.push({ lat: +a.toFixed(6), lng: +b.toFixed(6) })
  }
  return out
}

export function seedStations(): Station[] {
  return SEEDS.map((s) => {
    const fuels: { type: FuelType; status: Status }[] = [{ type: "petrol", status: s.status }, { type: "diesel", status: s.diesel ?? s.status }]
    const open = s.open ?? true
    const wait: [number, number] | null = s.cars === null || s.status === "out" ? null : [Math.max(5, Math.round((s.cars * 1.1) / 5) * 5), Math.max(10, Math.round((s.cars * 1.6) / 5) * 5)]
    return {
      id: s.id, name: s.name, area: s.area, lat: s.at[0], lng: s.at[1], status: s.status, updatedMin: s.updated, fuels,
      pumps: [
        { id: "p1", name: "Pump 1", type: "petrol", open: open && s.status !== "out" },
        { id: "p2", name: "Pump 2", type: "petrol", open: open && s.status === "has" },
        { id: "p3", name: "Pump 3", type: "diesel", open: false },
      ],
      queue: { cars: s.cars, waitMin: wait, phones: s.phones, updatedMin: Math.min(s.updated, 6), road: s.road, corridor: corridor(s.at, s.heading) },
      chance: { pct: s.pct, why: s.why },
      nextDelivery: s.next ? { when: s.next[0], source: s.next[1] } : null,
      lastDelivery: s.last ? { when: s.last[0], source: s.last[1] } : null,
      rationLitres: s.limit ?? null, hours: "06:00–20:00", openNow: open,
      busyHint: s.phones < 5 ? "Not enough visits yet to say" : "Usually busy 07:00–09:00",
    }
  })
}

/* Placeholder prices in MK per litre. NOT real MERA prices. */
export const PRICES: Record<FuelType, number> = { petrol: 1000, diesel: 1200 }
