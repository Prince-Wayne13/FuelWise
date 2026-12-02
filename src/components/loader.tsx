/* The loading look: the "Circle" and "Dots" styles from the inspiration sheet.
   Calm, one colour, no text inside. Slow motion stops when the person asks their device for less motion. */
import { cx } from "../lib/cx"

/** A ring with one bright arc that runs round it. */
export function Ring({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width={size} height={size} className={cx("shrink-0", className)} fill="none" strokeWidth="4" strokeLinecap="round">
      <circle cx="24" cy="24" r="19" stroke="currentColor" opacity="0.18" />
      <circle cx="24" cy="24" r="19" stroke="currentColor" className="ring-arc" pathLength="100" strokeDasharray="28 72" />
    </svg>
  )
}

/** Three dots that rise one after another. Used inside buttons and small spots. */
export function Dots({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx("inline-flex items-center gap-1.5", className)}>
      {[0, 1, 2].map((i) => <span key={i} className="dot size-2 rounded-full bg-current" style={{ animationDelay: `${i * 140}ms` }} />)}
    </span>
  )
}

/** A loading spot for one section of a page. */
export function LoadingBlock({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cx("flex grow flex-col items-center justify-center gap-4 px-6 py-16 text-teal-700", className)}>
      <Ring />
      <p className="text-small text-muted-foreground">{label}</p>
    </div>
  )
}
