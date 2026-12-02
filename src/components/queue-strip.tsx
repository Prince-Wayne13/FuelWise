/* The queue drawn to scale: one mark is one car, the block at the left is the pump. */
import { CAR_METRES } from "../../shared/contract.ts"
import { cx } from "../lib/cx"
import { MIN_PHONES } from "../lib/estimate"

export function QueueStrip({ cars, phones, size = "md" }: { cars: number | null; phones: number; size?: "md" | "lg" }) {
  const unknown = cars === null || phones < MIN_PHONES
  const rough = !unknown && phones < 15
  const n = unknown ? 0 : rough ? Math.round(cars / 5) * 5 : cars
  const h = size === "lg" ? "h-11" : "h-7"
  const label = unknown ? "Queue length unknown" : `${rough ? "About " : ""}${n} cars queued, about ${Math.round((n * CAR_METRES) / 10) * 10} metres`
  return (
    <div role="img" aria-label={label} className="flex items-start gap-[3px]">
      <span aria-hidden="true" className={cx("strong flex shrink-0 items-center justify-center bg-current px-2", h)}>
        <span className="text-small text-background">Pump</span>
      </span>
      {unknown ? (
        <span aria-hidden="true" className={cx("grow border border-dashed border-current opacity-60", h)} />
      ) : n === 0 ? (
        <span aria-hidden="true" className={cx("flex items-center pl-2 text-small", h)}>No queue</span>
      ) : (
        <span aria-hidden="true" className="flex grow flex-wrap gap-[3px]">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}
              className={cx("car", h, size === "lg" ? "w-2.5" : "w-1.5", rough && i >= n - 5 ? "border border-current" : "bg-current")} />
          ))}
        </span>
      )}
    </div>
  )
}
