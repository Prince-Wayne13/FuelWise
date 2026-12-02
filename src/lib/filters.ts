import type { Station } from "../../shared/contract.ts"
import { chance, MIN_PHONES } from "./estimate"

export type FilterId = "petrol" | "diesel" | "open" | "short"
const sells = (s: Station, fuel: "petrol" | "diesel") => s.fuels.some((f) => f.type === fuel && (f.status === "has" || f.status === "low"))

export const FILTERS: { id: FilterId; label: string; test: (s: Station) => boolean }[] = [
  { id: "petrol", label: "Petrol", test: (s) => sells(s, "petrol") },
  { id: "diesel", label: "Diesel", test: (s) => sells(s, "diesel") },
  { id: "open", label: "Open now", test: (s) => s.openNow === true },
  { id: "short", label: "Short queue", test: (s) => s.queue.phones >= MIN_PHONES && s.queue.cars !== null && s.queue.cars <= 20 },
]
export const applyFilters = <T extends Station>(list: T[], on: FilterId[]) => list.filter((s) => FILTERS.every((f) => !on.includes(f.id) || f.test(s)))
export const mayHaveFuel = (s: Station) => s.status === "has" || s.status === "low"

const RANK = { High: 0, Medium: 1, Unknown: 2, Low: 3 }
const rank = (s: Station) => RANK[chance({ pct: s.chance.pct, phones: s.queue.phones }).level]
export const byChanceThenDistance = <T extends Station & { km: number }>(a: T, b: T) => rank(a) - rank(b) || a.km - b.km
