/* DEMO DATA. Only the fuel prices are invented. Stations come from Google Places in the app,
   and a station only gets a status here once its manager posts one. */
import type { FuelType, Station } from "../shared/contract.ts"

export const PRICES: Record<FuelType, number> = { petrol: 1000, diesel: 1200 }

/** What the demo API remembers about a station before anything is known. The app fills in name and place from Google. */
export const blankStation = (id: string, name: string): Station => ({
  id, name, area: "Blantyre", lat: 0, lng: 0, status: "unknown", updatedMin: 0,
  fuels: [{ type: "petrol", status: "unknown" }, { type: "diesel", status: "unknown" }],
  pumps: [{ id: "p1", name: "Pump 1", type: "petrol", open: true }, { id: "p2", name: "Pump 2", type: "diesel", open: true }],
  queue: { cars: null, waitMin: null, phones: 0, updatedMin: 0, road: "", corridor: [] },
  chance: { pct: null, why: ["No recent station post"] },
  nextDelivery: null, lastDelivery: null, rationLitres: null, hours: "", openNow: null, busyHint: "",
})
