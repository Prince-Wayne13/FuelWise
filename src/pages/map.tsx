import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useOverlays } from "../components/shell"
import { IconFuel, IconLocate } from "../components/icons"
import { LoadingBlock } from "../components/loader"
import { StateBlock } from "../components/states"
import { Directions, StationRow, meta } from "../components/station"
import { Button, ButtonLink, Filters, StatusTag } from "../components/ui"
import { QueueStrip } from "../components/queue-strip"
import { useSnapshot } from "../lib/api"
import { chance, confidence } from "../lib/estimate"
import { applyFilters, byChanceThenDistance, FILTERS, mayHaveFuel, type FilterId } from "../lib/filters"
import { place, requestLocation, useLocation, ZOOM, type Placed } from "../lib/geo"
import { clearForcedState, useRoute } from "../lib/router"
import { mapsConfig, type MapsFailure } from "../map/loader"
import { Connect } from "../map/connect"
import { Search, type Found } from "../map/search"
import { Sheet, type Snap } from "../map/sheet"
import SchematicMap from "../map/schematic"
import type { Eta, View } from "../map/types"
import type { LatLng } from "../../shared/contract.ts"

const GoogleMap = lazy(() => import("../map/google"))

function Detail({ s, eta, onClose }: { s: Placed; eta: Eta | undefined; onClose: () => void }) {
  const { askFuel } = useOverlays()
  const c = chance({ pct: s.chance.pct, phones: s.queue.phones })
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <StatusTag status={s.status} />
        <button type="button" onClick={onClose} className="press strong -mt-1 min-h-11 text-small underline underline-offset-4">Back to list</button>
      </div>
      <h2 className="display mt-2 text-heading">{s.name}</h2>
      <p className="text-small text-muted-foreground">{meta(s)}</p>
      <div className="mt-4 pt-2"><QueueStrip cars={s.queue.cars} phones={s.queue.phones} /></div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6">
        <div><dt className="text-small text-muted-foreground">Chance of fuel</dt>
          <dd className="num text-[32px] leading-none">{c.level}</dd>
          <dd className="text-small text-muted-foreground">{c.percent ?? "Too few phones"}</dd></div>
        <div><dt className="text-small text-muted-foreground">Drive time</dt>
          <dd className="num text-[32px] leading-none">{eta === undefined ? "…" : eta === "unavailable" ? "n/a" : <>{eta.minutes}<span className="strong text-small"> min</span></>}</dd>
          <dd className="text-small text-muted-foreground">{eta === undefined ? "Checking traffic" : eta === "unavailable" ? "Connect Google Maps for drive time" : `${eta.km.toFixed(1)} km by road`}</dd></div>
      </dl>
      <p className="mt-3 text-small text-muted-foreground">{confidence(s.queue.phones)}. Compare stations before you go.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 pb-4">
        <ButtonLink href={`#/station/${s.id}`}>Open station</ButtonLink>
        <Button variant="line" onClick={() => askFuel(s.id)}>Did you get fuel?</Button>
        <Directions station={s} className="col-span-2" />
      </div>
    </div>
  )
}

export default function MapPage() {
  const { state, data, stale, retry } = useSnapshot()
  const { query } = useRoute()
  const loc = useLocation()
  const [config] = useState(mapsConfig)
  const [google, setGoogle] = useState<"loading" | "ready" | MapsFailure | "none">(config ? "loading" : "none")
  const [on, setOn] = useState<FilterId[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [snap, setSnap] = useState<Snap>("peek")
  const [view, setView] = useState<View | null>(null)
  const [pin, setPin] = useState<(LatLng & { name: string }) | null>(null)
  const [etas, setEtas] = useState<Record<string, Eta>>({})
  const [connect, setConnect] = useState(false)
  const [places, setPlaces] = useState<number | "unavailable" | null>(null)
  const [showPlaces, setShowPlaces] = useState(false)
  const [room, setRoom] = useState(600)
  const area = useRef<HTMLDivElement>(null)
  const forced = query.get("state")

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.height))
    if (area.current) ro.observe(area.current)
    return () => ro.disconnect()
  }, [state])

  const all = useMemo(() => place(data?.stations ?? [], loc.pos).sort(byChanceThenDistance), [data, loc.pos])
  const list = useMemo(() => applyFilters(all, on), [all, on])
  const selected = list.find((s) => s.id === selectedId) ?? null
  const moveTo = (at: LatLng, zoom: number) => setView({ at, zoom, key: Date.now() })
  const choose = (id: string | null) => {
    setSelectedId(id)
    const s = all.find((x) => x.id === id)
    if (s) { moveTo(s, Math.max(14, ZOOM)); setSnap((v) => (v === "full" ? "half" : v === "peek" ? "half" : v)) }
  }
  const toggle = (id: FilterId | null) => { setOn(id === null ? [] : on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); setSelectedId(null) }
  const found = async (f: Found) => {
    if ("stationId" in f) return choose(f.stationId)
    const at = await f.locate()
    if (at) { setPin({ ...at, name: f.title }); setSelectedId(null); moveTo(at, 14) }
  }
  useEffect(() => { if (loc.status === "on" && loc.pos) moveTo(loc.pos, 14) }, [loc.status, loc.pos])

  const reset = () => { clearForcedState(); void retry() }
  if (state === "noperm" || (loc.status === "denied" && forced === "noperm"))
    return <StateBlock title="Location is off" line="Allow location near stations to see distance and drive time. Stations stay on the map either way." button="Allow near stations" onClick={() => { requestLocation(); reset() }} />
  if (state === "error") return <StateBlock title="Couldn’t load stations" line="Check your connection. The map keeps the last stations it saw when it has them." button="Try again" onClick={reset} />
  if (state === "empty") return <StateBlock title="No stations have posted" line="Nothing to show on the map yet." button="Check again" onClick={reset} />
  if (state === "loading" || !data)
    return <LoadingBlock label="Loading the map" />

  const mapProps = { stations: list, selectedId: selected?.id ?? null, onSelect: choose, user: loc.pos, pin, view }
  const live = google === "ready" || google === "loading"
  const notice =
    google === "none" ? "Showing a plain grid. Connect Google Maps for streets and drive times."
      : google === "key" ? "Google refused the key. Check its website restriction and that the three APIs are on."
        : google === "network" ? "Google Maps didn’t load. Showing a plain grid." : null

  const controls = (
    <div className="flex flex-col gap-1">
      <Search stations={all} google={google === "ready"} onPick={found} />
      <Filters label="Filter stations" items={FILTERS} on={on} toggle={toggle} />
    </div>
  )
  const listing = selected ? <Detail s={selected} eta={google === "ready" ? etas[selected.id] : "unavailable"} onClose={() => setSelectedId(null)} /> : (
    <>
      <p aria-live="polite" className="py-2 text-small text-muted-foreground">
        {list.length} {list.length === 1 ? "station" : "stations"}, {list.filter(mayHaveFuel).length} may have fuel. Best chance first.
        {stale ? " Saved copy; you may be offline." : ""}
      </p>
      {list.length ? <ul>{list.map((s) => <li key={s.id}><StationRow station={s} level="h2" onOpen={() => choose(s.id)} /></li>)}</ul>
        : <div className="py-8"><p>No station matches.</p><Button className="mt-4" onClick={() => setOn([])}>Clear filters</Button></div>}
    </>
  )

  const surface = (
    <>
      {live && config ? (
        <Suspense fallback={null}>
          <GoogleMap {...mapProps} config={config} showPlaces={showPlaces}
            onReady={() => setGoogle("ready")} onFail={setGoogle}
            onEta={(id, e) => setEtas((m) => ({ ...m, [id]: e }))} onPlaces={setPlaces} />
        </Suspense>
      ) : <SchematicMap {...mapProps} topInset={0} />}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
        <Button variant="line" className="min-h-11 px-4 text-small shadow-float"
          onClick={() => { if (loc.pos) moveTo(loc.pos, 15); else requestLocation() }}>
          <IconLocate />{loc.status === "asking" ? "Finding you…" : loc.status === "denied" ? "Location is off" : "Near me"}
        </Button>
        {google === "ready" ? (
          <Button variant="line" className="min-h-11 px-4 text-small shadow-float" aria-pressed={showPlaces} onClick={() => setShowPlaces((v) => !v)}>
            <IconFuel />{showPlaces ? `Hide other fuel stops${typeof places === "number" ? ` (${places})` : ""}` : "Show other fuel stops"}
          </Button>
        ) : null}
      </div>
      {notice ? (
        <div className="absolute bottom-3 left-3 z-10 hidden max-w-sm items-center gap-4 rounded-card bg-card p-3 text-small shadow-float md:flex">
          <span>{notice}</span>
          <button type="button" className="press strong shrink-0 underline underline-offset-4" onClick={() => setConnect(true)}>{google === "none" ? "Connect" : "Fix key"}</button>
        </div>
      ) : null}
    </>
  )

  return (
    <>
      <h1 className="sr-only">Map of stations</h1>
      <div className="grid min-h-0 grow md:grid-cols-[400px_minmax(0,1fr)]">
        <div className="hidden min-h-0 flex-col border-r bg-background md:flex">
          <div className="border-b px-4 py-3">{controls}</div>
          <div className="min-h-0 grow overflow-y-auto px-4">{listing}</div>
        </div>
        <div ref={area} className="relative min-h-0 md:min-h-0">
          {surface}
          {/* phones: search floats on top, the list lives in the sheet */}
          <div className="absolute inset-x-3 top-3 z-10 rounded-card bg-card px-3 shadow-float md:hidden">
            {controls}
          </div>
          <div className="md:hidden">
            <Sheet snap={snap} onSnap={setSnap} room={room}>{listing}</Sheet>
          </div>
          {notice ? (
            <button type="button" onClick={() => setConnect(true)} className="press absolute top-[118px] left-3 z-10 hidden max-w-[60%] rounded-ctl bg-card px-2 py-1 text-left text-[11px] underline max-md:block">{notice}</button>
          ) : null}
        </div>
      </div>
      <Connect open={connect} onClose={() => setConnect(false)} config={config} />
    </>
  )
}
