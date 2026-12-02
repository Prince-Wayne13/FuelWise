import type { FuelType, Status } from "../../shared/contract.ts"

export type { FuelType, Status }
export const FUEL_LABEL: Record<FuelType, string> = { petrol: "Petrol", diesel: "Diesel" }

/** Status is never colour alone: every use takes colour + mark shape + word from here. */
export const STATUS: Record<Status, { label: string; chip: string; edge: string; block: string; meaning: string; manager: string }> = {
  has: { label: "Has fuel", chip: "bg-has-tint text-has-text", edge: "border-l-has", block: "bg-has text-card", meaning: "The station says fuel is in stock.", manager: "Fuel is in stock" },
  low: { label: "Low", chip: "bg-low-tint text-low-text", edge: "border-l-low", block: "bg-low text-foreground", meaning: "Stock is running down. It may finish soon.", manager: "Stock is running down" },
  out: { label: "Out", chip: "bg-out-tint text-out-text", edge: "border-l-out", block: "bg-out text-card", meaning: "No fuel right now. Try another station.", manager: "No fuel to sell" },
  unknown: { label: "Unknown", chip: "bg-unk-tint text-unk-text", edge: "border-l-unk", block: "bg-unk text-foreground", meaning: "No recent post. Treat it as a guess.", manager: "Not sure yet" },
}
