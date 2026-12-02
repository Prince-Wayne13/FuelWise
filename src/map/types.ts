import type { LatLng } from "../../shared/contract.ts"
import type { Placed } from "../lib/geo"

export type Eta = { minutes: number; km: number } | "unavailable"
export type View = { at: LatLng; zoom: number; key: number }
export type MapProps = {
  stations: Placed[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  user: LatLng | null
  /** a searched place, marked on the map */
  pin: (LatLng & { name: string }) | null
  /** a request to move the camera; a new key repeats it */
  view: View | null
}
