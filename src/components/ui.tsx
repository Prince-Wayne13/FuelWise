/* Core parts: buttons, status, text tabs, segmented choice. */
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react"
import { cx } from "../lib/cx"
import { STATUS, type Status } from "../lib/status"

/* One primary look: ink button. */
const VARIANT = {
  solid: "bg-foreground text-card rounded-ctl",
  signal: "bg-foreground text-card rounded-ctl",
  line: "border border-foreground rounded-ctl bg-card text-foreground",
  text: "px-0 underline decoration-1 underline-offset-[6px]",
}
type Variant = keyof typeof VARIANT
const button = (variant: Variant, className?: string) =>
  cx("press strong inline-flex min-h-12 items-center justify-center gap-2 text-center text-body", variant === "text" ? "" : "px-6", VARIANT[variant], className)

export const Button = ({ variant = "solid", className, type = "button", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) =>
  <button type={type} className={button(variant, className)} {...p} />
export const ButtonLink = ({ variant = "solid", className, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant }) =>
  <a className={button(variant, className)} {...p} />

/** Opens Google Maps with driving directions. The arrow says you are leaving the app. */
export const Leaves = () => (
  <svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 10 10 2M3.5 2H10v6.5" /></svg>
)

/** Four square marks that differ by shape, so status reads without colour. */
export function Mark({ status, size = 10 }: { status: Status; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" width={size} height={size} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4">
      {status === "has" ? <rect width="10" height="10" fill="currentColor" stroke="none" /> : null}
      {status === "low" ? <><rect x=".7" y=".7" width="8.6" height="8.6" /><rect y="5" width="10" height="5" fill="currentColor" stroke="none" /></> : null}
      {status === "out" ? <><rect x=".7" y=".7" width="8.6" height="8.6" /><path d="M1 1l8 8M9 1 1 9" /></> : null}
      {status === "unknown" ? <rect x=".7" y=".7" width="8.6" height="8.6" strokeDasharray="2.4 1.9" /> : null}
    </svg>
  )
}

export const StatusTag = ({ status, className }: { status: Status; className?: string }) => (
  <span className={cx("strong inline-flex min-h-7 items-center gap-2 rounded-full px-3 text-small whitespace-nowrap", STATUS[status].chip, className)}>
    <Mark status={status} />{STATUS[status].label}
  </span>
)

/** Text filters: the chosen one is underlined, the rest stay quiet. */
export function Filters<T extends string>({ label, items, on, toggle }: { label: string; items: { id: T; label: string }[]; on: T[]; toggle: (id: T | null) => void }) {
  const cls = (active: boolean) => cx("press strong min-h-11 shrink-0 rounded-full border px-4 text-small whitespace-nowrap", active ? "border-foreground bg-foreground text-card" : "border-border bg-card")
  return (
    <div role="group" aria-label={label} className="tabs-scroll flex gap-2 overflow-x-auto">
      <button type="button" aria-pressed={on.length === 0} className={cls(on.length === 0)} onClick={() => toggle(null)}>All</button>
      {items.map((f) => <button key={f.id} type="button" aria-pressed={on.includes(f.id)} className={cls(on.includes(f.id))} onClick={() => toggle(f.id)}>{f.label}</button>)}
    </div>
  )
}

/** A radio group drawn as one sharp segmented block. */
export function Segments<T extends string | number>({ name, label, options, value, onChange, className }: {
  name: string; label: string; options: { value: T; label: ReactNode }[]; value: T | null; onChange: (v: T) => void; className?: string
}) {
  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map((o) => (
          <label key={String(o.value)} className={cx("strong relative flex min-h-12 cursor-pointer items-center justify-center px-2 text-center has-focus-visible:z-10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", "rounded-ctl border", value === o.value ? "border-teal-700 bg-teal-700 text-card" : "border-border bg-card")}>
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Label on the left, fact on the right, hairline between. */
export const Fact = ({ label, value, note }: { label: string; value: ReactNode; note?: string }) => (
  <div className="flex min-h-14 items-baseline justify-between gap-6 border-b border-border py-3">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right"><span className="strong">{value}</span>{note ? <span className="block text-small text-muted-foreground">{note}</span> : null}</dd>
  </div>
)

