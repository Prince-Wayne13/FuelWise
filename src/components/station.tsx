/* A station: status, name, distance and age, round Directions button. Nothing else (build brief). */
import { directionsUrl } from "../lib/api"
import { cx } from "../lib/cx"
import { ago } from "../lib/estimate"
import type { Placed } from "../lib/geo"
import { StatusTag } from "./ui"

export const meta = (s: Placed) => `${s.away}. Updated ${ago(s.updatedMin)}`

export const Directions = ({ station, className }: { station: Placed; className?: string }) => (
  <a href={directionsUrl(station)} target="_blank" rel="noreferrer" aria-label={`Directions to ${station.name}`}
    className={cx("press relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-card", className)}>
    <svg aria-hidden="true" viewBox="0 0 12 12" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 10 10 2M3.5 2H10v6.5" /></svg>
  </a>
)

export function StationRow({ station: s, onOpen, level = "h3" }: { station: Placed; onOpen?: () => void; level?: "h2" | "h3" }) {
  const H = level
  const name = "name text-left text-body after:absolute after:inset-0"
  return (
    <article className="relative mb-2 flex items-center gap-4 rounded-card bg-card p-4">
      <div className="min-w-0 grow">
        <StatusTag status={s.status} />
        <H className="mt-2">{onOpen ? <button type="button" onClick={onOpen} className={name}>{s.name}</button> : <a href={`#/station/${s.id}`} className={name}>{s.name}</a>}</H>
        <p className="text-small text-muted-foreground">{meta(s)}</p>
      </div>
      <Directions station={s} />
    </article>
  )
}
