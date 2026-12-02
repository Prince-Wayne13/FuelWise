/* The API contract. The mock server and the app both read it; a real backend must match it. */
export type Status = "has" | "low" | "out" | "unknown"
export type FuelType = "petrol" | "diesel"
export const STATUSES: Status[] = ["has", "low", "out", "unknown"]
export const FUELS: FuelType[] = ["petrol", "diesel"]
export const LIMITS = [10, 20, 40]
/** Approximate metres per car in a queue (vault data signals note: 6 to 7 m). */
export const CAR_METRES = 6.5

export type LatLng = { lat: number; lng: number }
export type SupplyEvent = { when: string; source: string }
export type Pump = { id: string; name: string; type: FuelType; open: boolean }

export type Station = LatLng & {
  id: string
  name: string
  area: string
  status: Status
  updatedMin: number
  fuels: { type: FuelType; status: Status }[]
  pumps: Pump[]
  queue: {
    cars: number | null
    waitMin: [number, number] | null
    /** app users counted inside the queue corridor */
    phones: number
    updatedMin: number
    road: string
    /** approach road line, starting at the pump */
    corridor: LatLng[]
  }
  chance: { pct: number | null; why: string[] }
  nextDelivery: SupplyEvent | null
  lastDelivery: SupplyEvent | null
  rationLitres: number | null
  hours: string
  /** null when Google does not list opening hours */
  openNow: boolean | null
  busyHint: string
}

export type Snapshot = {
  stations: Station[]
  nearby: { pct: number | null; phones: number; updatedMin: number }
  alert: { stationId: string; title: string; line: string } | null
  changedNearby: number
  /** MK per litre */
  prices: Record<FuelType, number>
  managerStationId: string | null
}

/* POST /stations/:id/status */
export type StatusPost = { fuel: FuelType; status: Status; limit: number | null; /** used only to word the alert */ name?: string }
/* PATCH /stations/:id/pumps/:pumpId */
export type PumpPatch = { open: boolean }
/* POST /reports */
export type DriverReport = { stationId: string; outcome: "yes" | "no" | "rationed"; litres?: number }
