/* Stand-in until Google Maps is connected: true coordinates on a plain grid.
   It draws no roads or places, so nothing on it is made up. */
import { useEffect, useMemo, useRef, useState } from "react"
import { CAR_METRES, type LatLng } from "../../shared/contract.ts"
import { MIN_PHONES } from "../lib/estimate"
import { CENTRE, slicePath, type Placed } from "../lib/geo"
import { mayHaveFuel } from "../lib/filters"
import { IconMinus, IconPlus } from "../components/icons"
import { Pin, SearchPin, UserDot } from "./pin"
import type { MapProps } from "./types"

/* Web Mercator, the same projection Google Maps uses */
const world = (p: LatLng, zoom: number) => {
  const n = 256 * 2 ** zoom
  const s = Math.sin((p.lat * Math.PI) / 180)
  return { x: ((p.lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }
}
const unworld = (x: number, y: number, zoom: number): LatLng => {
  const n = 256 * 2 ** zoom
  return { lng: (x / n) * 360 - 180, lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI }
}

function fit(stations: Placed[], w: number, h: number) {
  if (!stations.length) return { at: CENTRE, zoom: 13 }
  const lats = stations.map((s) => s.lat), lngs = stations.map((s) => s.lng)
  const nw = world({ lat: Math.max(...lats), lng: Math.min(...lngs) }, 0), se = world({ lat: Math.min(...lats), lng: Math.max(...lngs) }, 0)
  const zoom = Math.log2(Math.min(Math.max(80, w - 140) / (se.x - nw.x || 1), Math.max(80, h - 170) / (se.y - nw.y || 1)))
  const at = unworld(((nw.x + se.x) / 2) , ((nw.y + se.y) / 2), 0)
  return { at, zoom: Math.min(15, Math.max(11, zoom)) }
}

type Group = { x: number; y: number; members: Placed[] }

export default function SchematicMap({ stations, selectedId, onSelect, user, pin, view, topInset = 0 }: MapProps & { topInset?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [camera, setCamera] = useState<{ at: LatLng; zoom: number } | null>(null)
  const drag = useRef<{ x: number; y: number; at: LatLng } | null>(null)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { if (view) setCamera({ at: view.at, zoom: view.zoom }) }, [view])

  /* until the person moves the map, keep every station in view */
  const cam = useMemo(() => camera ?? fit(stations, size.w, size.h - topInset), [camera, stations, size, topInset])
  const centre = world(cam.at, cam.zoom)
  const xy = (p: LatLng) => { const q = world(p, cam.zoom); return { x: q.x - centre.x + size.w / 2, y: q.y - centre.y + (size.h + topInset) / 2 } }
  const zoomBy = (d: number) => setCamera({ at: cam.at, zoom: Math.min(17, Math.max(11, cam.zoom + d)) })

  /* markers that would overlap are shown as one group */
  const groups: Group[] = []
  const ordered = [...stations].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId) || a.km - b.km)
  for (const s of ordered) {
    const p = xy(s)
    const near = cam.zoom < 15 && s.id !== selectedId ? groups.find((g) => g.members[0].id !== selectedId && Math.abs(g.x - p.x) < 100 && Math.abs(g.y - p.y) < 44) : undefined
    if (near) near.members.push(s)
    else groups.push({ ...p, members: [s] })
  }

  /* grid lines every 0.01 or 0.02 degrees */
  const step = cam.zoom >= 13.5 ? 0.01 : 0.02
  const nw = unworld(centre.x - size.w / 2, centre.y - (size.h + topInset) / 2, cam.zoom)
  const se = unworld(centre.x + size.w / 2, centre.y + size.h, cam.zoom)
  const range = (a: number, b: number) => (size.w ? Array.from({ length: Math.min(40, Math.ceil((b - a) / step)) }, (_, i) => Math.ceil(a / step) * step + i * step).filter((v) => v <= b) : [])
  const metresPerPx = (156543.03 * Math.cos((cam.at.lat * Math.PI) / 180)) / 2 ** cam.zoom
  const bar = [2000, 1000, 500, 250, 100].find((m) => m / metresPerPx <= 110) ?? 100

  return (
    <div ref={box} className="absolute inset-0 touch-none overflow-hidden bg-teal-50"
      onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; drag.current = { x: e.clientX, y: e.clientY, at: cam.at }; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const c = world(d.at, cam.zoom)
        setCamera({ at: unworld(c.x - (e.clientX - d.x), c.y - (e.clientY - d.y), cam.zoom), zoom: cam.zoom })
      }}
      onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) onSelect(null) }}>
      <svg aria-hidden="true" className="absolute inset-0 size-full text-foreground">
        {range(nw.lng, se.lng).map((lng) => { const x = xy({ lat: cam.at.lat, lng }).x; return <g key={`v${lng.toFixed(3)}`}><line x1={x} x2={x} y1="0" y2="100%" stroke="var(--teal-100)" /><text x={x + 4} y={size.h - 6} fontSize="11" fill="var(--muted-foreground)">{lng.toFixed(2)} E</text></g> })}
        {range(se.lat, nw.lat).map((lat) => { const y = xy({ lat, lng: cam.at.lng }).y; return <g key={`h${lat.toFixed(3)}`}><line x1="0" x2="100%" y1={y} y2={y} stroke="var(--teal-100)" /><text x="6" y={y - 4} fontSize="11" fill="var(--muted-foreground)">{Math.abs(lat).toFixed(2)} S</text></g> })}
        {stations.filter((s) => (s.id === selectedId || cam.zoom >= 14) && s.queue.cars && s.queue.phones >= MIN_PHONES).map((s) => {
          const line = (path: LatLng[]) => path.map((p) => { const q = xy(p); return `${q.x},${q.y}` }).join(" ")
          return <g key={s.id} fill="none" stroke="currentColor">
            <polyline points={line(s.queue.corridor)} strokeOpacity="0.25" strokeWidth="2" />
            <polyline points={line(slicePath(s.queue.corridor, s.queue.cars! * CAR_METRES))} strokeWidth={s.id === selectedId ? 6 : 4} strokeDasharray="6 4" />
          </g>
        })}
      </svg>

      {groups.map((g) => {
        const [first] = g.members
        const key = g.members.map((m) => m.id).join()
        if (g.members.length === 1)
          return (
            <button key={first.id} type="button" onClick={() => onSelect(first.id)} aria-pressed={first.id === selectedId}
              aria-label={`${first.name}, ${first.status === "has" ? "has fuel" : first.status}`}
              className="absolute -translate-x-1/2 -translate-y-full" style={{ left: g.x, top: g.y, zIndex: first.id === selectedId ? 20 : 2 }}>
              <Pin station={first} selected={first.id === selectedId} />
            </button>
          )
        const open = g.members.filter(mayHaveFuel).length
        return (
          <button key={key} type="button" aria-label={`${g.members.length} stations, ${open} may have fuel. Zoom in.`}
            onClick={() => setCamera({ at: { lat: g.members.reduce((n, m) => n + m.lat, 0) / g.members.length, lng: g.members.reduce((n, m) => n + m.lng, 0) / g.members.length }, zoom: Math.min(17, cam.zoom + 1.4) })}
            className="press absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-stretch overflow-hidden rounded-ctl border border-foreground bg-teal-900 text-card shadow-float" style={{ left: g.x, top: g.y }}>
            <span className="num flex min-w-11 items-center justify-center bg-card px-2 text-[30px] text-foreground">{g.members.length}</span>
            <span className="flex flex-col justify-center px-2 py-1 text-left text-[12px] leading-tight whitespace-nowrap"><span className="strong">stations</span><span>{open} may have fuel</span></span>
          </button>
        )
      })}
      {user ? <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: xy(user).x, top: xy(user).y }}><UserDot /></div> : null}
      {pin ? <div className="absolute -translate-x-1/2 -translate-y-full" style={{ left: xy(pin).x, top: xy(pin).y }}><SearchPin name={pin.name} /></div> : null}

      <div className="absolute bottom-6 left-3 flex flex-col gap-1">
        <span className="text-[11px] text-muted-foreground">{bar >= 1000 ? `${bar / 1000} km` : `${bar} m`}</span>
        <span aria-hidden="true" className="h-1.5 border-x border-b border-foreground" style={{ width: bar / metresPerPx }} />
      </div>
      <div className="absolute right-3 bottom-20 hidden flex-col border border-foreground bg-card md:flex">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1)} className="press flex size-11 items-center justify-center border-b border-border"><IconPlus /></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-1)} className="press flex size-11 items-center justify-center"><IconMinus /></button>
      </div>
    </div>
  )
}
