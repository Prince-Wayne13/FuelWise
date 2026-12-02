/* The queue in plain words with a few car icons. Each icon stands for several cars, so a long queue stays tidy. */
import { CAR_METRES } from "../../shared/contract.ts"
import { MIN_PHONES } from "../lib/estimate"
import { IconCar } from "./icons"

const MAX_ICONS = 6

export function QueueStrip({ cars, phones, size = "md" }: { cars: number | null; phones: number; size?: "md" | "lg" }) {
  const unknown = cars === null || phones < MIN_PHONES
  const rough = !unknown && phones < 15
  const n = unknown ? 0 : rough ? Math.round(cars / 5) * 5 : cars
  const metres = Math.round((n * CAR_METRES) / 10) * 10
  const text = unknown ? "Queue length unknown" : n === 0 ? "No queue" : `${rough ? "About " : ""}${n} ${n === 1 ? "car" : "cars"} queued, about ${metres} metres`
  const icons = unknown || n === 0 ? 0 : Math.max(1, Math.min(MAX_ICONS, Math.ceil(n / 5)))
  const px = size === "lg" ? 26 : 20

  return (
    <div role="img" aria-label={text} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {icons ? (
        <span aria-hidden="true" className="flex items-center gap-1">
          {Array.from({ length: icons }, (_, i) => <IconCar key={i} size={px} className="car" style={{ "--i": i } as React.CSSProperties} />)}
        </span>
      ) : <IconCar aria-hidden="true" size={px} className="opacity-50" />}
      <span aria-hidden="true" className="text-small">{text}</span>
    </div>
  )
}
