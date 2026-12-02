import { useEffect, useRef, useState } from "react"
import { FuelBudget } from "../components/fuel-budget"
import { useOverlays } from "../components/shell"
import { LoadingScreen, Skeleton, StateBlock } from "../components/states"
import { StationRow } from "../components/station"
import { Button, Filters } from "../components/ui"
import { useSnapshot } from "../lib/api"
import { ago, chance, confidence } from "../lib/estimate"
import { applyFilters, byChanceThenDistance, FILTERS, mayHaveFuel, type FilterId } from "../lib/filters"
import { place, requestLocation, useLocation } from "../lib/geo"
import { clearForcedState, useRoute } from "../lib/router"

let opened = false

export default function Home() {
  const { state, data, stale, retry } = useSnapshot()
  const { toast } = useOverlays()
  const { query } = useRoute()
  const loc = useLocation()
  const fuel = query.get("fuel")
  const [first, setFirst] = useState(() => !opened && !query.get("state"))
  const [on, setOn] = useState<FilterId[]>(fuel === "petrol" || fuel === "diesel" ? [fuel] : [])
  const [q, setQ] = useState("")
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => { if (!first) return; const t = setTimeout(() => { opened = true; setFirst(false) }, 1400); return () => clearTimeout(t) }, [first])
  useEffect(() => { if (query.get("focus") === "search") search.current?.focus() }, [query, first, state])

  if (query.get("state") === "calculating" || (first && !query.get("state"))) return <LoadingScreen />
  const reset = () => { clearForcedState(); void retry() }
  if (state === "noperm") return <StateBlock title="Location is off" line="Allow location near stations to see fuel close to you." button="Allow near stations" onClick={() => { requestLocation(); reset() }} />
  if (state === "error") return <StateBlock title="Couldn’t load stations" line="Check your connection and try again." button="Try again" onClick={reset} />
  if (state === "empty") return <StateBlock title="No stations have posted" line="Nothing nearby has posted yet." button="Check again" onClick={reset} />
  if (state === "loading" || !data)
    return <div role="status" className="mx-auto w-full max-w-3xl px-3 pt-8"><h1 className="sr-only">Loading stations</h1><Skeleton className="h-10 w-2/3" /><Skeleton className="mt-6 h-32" /><Skeleton className="mt-2 h-28" /></div>

  const list = applyFilters(place(data.stations, loc.pos), on).filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase())).sort(byChanceThenDistance)
  const c = chance(data.nearby)

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pt-8 pb-8">
      <h1 className="display text-title uppercase">Find fuel</h1>
      <section aria-labelledby="c-h" className="panel mt-6 p-4 md:p-6">
        <h2 id="c-h" className="text-body">Chance of finding fuel nearby</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3"><span className="num text-[48px] leading-none">{c.level}</span><span className="name text-sub text-muted-foreground">{c.percent}</span></p>
        <p className="mt-2 text-small text-muted-foreground">{confidence(data.nearby.phones)}. Updated {ago(data.nearby.updatedMin)}. Compare stations before you go.{stale ? " Saved copy; you may be offline." : ""}</p>
      </section>
      {data.alert ? <a href={`#/station/${data.alert.stationId}`} className="press mt-2 block rounded-card bg-low-tint p-4 text-low-text"><span className="strong">{data.alert.title}</span> <span className="text-small">{data.alert.line}</span></a> : null}

      <section aria-labelledby="st-h" className="mt-10">
        <div className="flex items-baseline justify-between"><h2 id="st-h" className="text-heading">Stations</h2><span aria-live="polite" className="text-small text-muted-foreground">{list.length} shown, {list.filter(mayHaveFuel).length} may have fuel</span></div>
        <input ref={search} type="search" aria-label="Search stations" placeholder="Search stations" value={q} onChange={(e) => setQ(e.target.value)} className="field mt-2" />
        <div className="mt-3"><Filters label="Filter stations" items={FILTERS} on={on} toggle={(id) => setOn(id === null ? [] : on.includes(id) ? on.filter((x) => x !== id) : [...on, id])} /></div>
        <p className="my-3 text-small text-muted-foreground">Best chance first, then nearest.</p>
        {list.length ? <ul>{list.map((s) => <li key={s.id}><StationRow station={s} level="h3" /></li>)}</ul>
          : <div className="py-8"><p>No station matches that.</p><Button className="mt-4" onClick={() => { setOn([]); setQ("") }}>Clear filters</Button></div>}
      </section>

      <details className="panel group mt-10">
        <summary className="name flex min-h-14 items-center justify-between px-4">Fuel budget<span aria-hidden="true" className="group-open:hidden">+</span><span aria-hidden="true" className="hidden group-open:inline">−</span></summary>
        <div className="px-4 pb-4"><FuelBudget prices={data.prices} onFind={(f) => { setOn([f]); setQ(""); toast({ title: `Showing ${f} stations`, line: "Limits per car may apply." }) }} /></div>
      </details>
    </div>
  )
}
