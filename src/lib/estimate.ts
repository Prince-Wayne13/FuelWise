/** Honest estimates: say less when fewer phones are counted. */
export const MIN_PHONES = 5
const FIRM_PHONES = 15

export type Level = "High" | "Medium" | "Low" | "Unknown"
export type Estimate = { pct: number | null; phones: number }

export function chance({ pct, phones }: Estimate): { level: Level; percent: string | null; bars: 0 | 1 | 2 | 3 } {
  if (pct === null || phones < MIN_PHONES) return { level: "Unknown", percent: null, bars: 0 }
  const rounded = Math.round(pct / 10) * 10
  const level: Level = rounded >= 70 ? "High" : rounded >= 40 ? "Medium" : "Low"
  return { level, percent: `about ${rounded}%`, bars: level === "High" ? 3 : level === "Medium" ? 2 : 1 }
}

export function queueCars(cars: number | null, phones: number): string | null {
  if (cars === null || phones < MIN_PHONES) return null
  return phones < FIRM_PHONES ? `~${Math.round(cars / 5) * 5}` : `${cars}`
}

export function waitRange(wait: [number, number] | null, phones: number): string | null {
  if (!wait || phones < MIN_PHONES) return null
  return `${wait[0]}–${wait[1]}`
}

export function confidence(phones: number): string {
  if (phones === 0) return "No phones counted yet"
  if (phones < MIN_PHONES) return `Only ${phones} ${phones === 1 ? "phone" : "phones"}: too few to estimate`
  return `Based on ${phones} phones`
}

export const ago = (min: number) =>
  min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ago`

export const queueLine = (cars: number | null, phones: number) => {
  const q = queueCars(cars, phones)
  return q === null ? "queue unknown" : `${q} ${q === "1" ? "car" : "cars"}`
}
