/* The Google map: Advanced Markers, clustering, queue lines, drive time (Routes API)
   and Google's own list of fuel stations (Places API, New). */
import { MarkerClusterer, SuperClusterAlgorithm, type Renderer } from "@googlemaps/markerclusterer"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { CAR_METRES, type LatLng } from "../../shared/contract.ts"
import { MIN_PHONES } from "../lib/estimate"
import { BOUNDS, CENTRE, slicePath, ZOOM } from "../lib/geo"
import { lib, loadGoogle, onKeyRejected, type MapsConfig, type MapsFailure } from "./loader"
import { Pin, SearchPin, UserDot } from "./pin"
import type { Eta, MapProps } from "./types"

type Props = MapProps & {
  config: MapsConfig
  onReady: () => void
  onFail: (why: MapsFailure) => void
  onEta: (stationId: string, eta: Eta) => void
  showPlaces: boolean
  onPlaces: (count: number | "unavailable") => void
}
type Ready = { map: google.maps.Map; maps: google.maps.MapsLibrary; marker: google.maps.MarkerLibrary; clusters: MarkerClusterer }
type Held = { marker: google.maps.marker.AdvancedMarkerElement; host: HTMLDivElement }

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function element(tag: string, className: string, text?: string) {
  const el = document.createElement(tag)
  el.className = className
  if (text !== undefined) el.textContent = text
  return el
}

/** A single marker whose contents React fills through the returned host element. */
function useExtraMarker(g: Ready | null, at: LatLng | null, title: string) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!g || !at) return setHost(null)
    const div = document.createElement("div")
    const marker = new g.marker.AdvancedMarkerElement({ map: g.map, position: { lat: at.lat, lng: at.lng }, title, zIndex: 900 })
    marker.append(div)
    setHost(div)
    return () => { marker.map = null }
  }, [g, at, title])
  return host
}

export default function GoogleMap({ config, stations, selectedId, onSelect, user, pin, view, onReady, onFail, onEta, showPlaces, onPlaces }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const [g, setG] = useState<Ready | null>(null)
  const held = useRef(new Map<string, Held>())
  const status = useRef(new WeakMap<object, boolean>())
  const [, setPortals] = useState(0)
  const [zoom, setZoom] = useState(ZOOM)
  const handlers = useRef({ onSelect, onReady, onFail, onEta, onPlaces })
  handlers.current = { onSelect, onReady, onFail, onEta, onPlaces }
  const selected = stations.find((s) => s.id === selectedId) ?? null

  /* create the map once */
  useEffect(() => {
    let live = true
    const stop = onKeyRejected(() => handlers.current.onFail("key"))
    loadGoogle(config).then(
      ({ maps, marker }) => {
        if (!live || !el.current) return
        const map = new maps.Map(el.current, {
          center: CENTRE, zoom: ZOOM, minZoom: 11, mapId: config.mapId, colorScheme: "LIGHT",
          restriction: { latLngBounds: { north: BOUNDS.north + 0.1, south: BOUNDS.south - 0.1, east: BOUNDS.east + 0.12, west: BOUNDS.west - 0.12 } },
          disableDefaultUI: true, zoomControl: window.matchMedia("(min-width: 768px)").matches,
          clickableIcons: false, gestureHandling: "greedy", backgroundColor: css("--background"),
        })
        map.addListener("click", () => handlers.current.onSelect(null))
        map.addListener("zoom_changed", () => setZoom(map.getZoom() ?? ZOOM))
        /* a cluster shows how many stations it holds and how many may have fuel */
        const renderer: Renderer = {
          render: ({ count, position, markers = [] }) => {
            const open = markers.filter((m) => status.current.get(m)).length
            const box = element("div", "flex cursor-pointer items-stretch overflow-hidden rounded-ctl border border-foreground bg-teal-900 text-card shadow-float")
            box.append(element("span", "num flex min-w-11 items-center justify-center bg-card px-2 text-[30px] text-foreground", String(count)))
            const words = element("span", "flex flex-col justify-center px-2 py-1 text-left text-[12px] leading-tight")
            words.append(element("span", "strong", "stations"), element("span", "", `${open} may have fuel`))
            box.append(words)
            const m = new marker.AdvancedMarkerElement({ position, title: `${count} stations, ${open} may have fuel. Zoom in.`, zIndex: 100 + count })
            m.append(box)
            return m
          },
        }
        const clusters = new MarkerClusterer({ map, markers: [], renderer, algorithm: new SuperClusterAlgorithm({ radius: 70, maxZoom: 12 }) })
        setG({ map, maps, marker, clusters })
        handlers.current.onReady()
      },
      () => live && handlers.current.onFail("network"),
    )
    return () => { live = false; stop() }
  }, [config])

  /* one marker per station; React draws its contents through a portal */
  useEffect(() => {
    if (!g) return
    let changed = false
    const wanted = new Set(stations.map((s) => s.id))
    for (const [id, h] of held.current) {
      if (wanted.has(id)) continue
      g.clusters.removeMarker(h.marker, true)
      h.marker.map = null
      held.current.delete(id)
      changed = true
    }
    for (const s of stations) {
      let h = held.current.get(s.id)
      if (!h) {
        const host = document.createElement("div")
        const marker = new g.marker.AdvancedMarkerElement({ position: s, gmpClickable: true })
        marker.append(host)
        marker.addEventListener("gmp-click", () => handlers.current.onSelect(s.id))
        h = { marker, host }
        held.current.set(s.id, h)
        changed = true
      }
      h.marker.title = `${s.name}: ${s.status === "has" ? "has fuel" : s.status}`
      status.current.set(h.marker, s.status === "has" || s.status === "low")
    }
    /* the chosen station is never hidden inside a cluster */
    g.clusters.clearMarkers(true)
    for (const [id, h] of held.current) {
      h.marker.zIndex = id === selectedId ? 1000 : 1
      if (id === selectedId) h.marker.map = g.map
      else g.clusters.addMarker(h.marker, true)
    }
    g.clusters.render()
    if (changed) setPortals((n) => n + 1)
  }, [g, stations, selectedId])

  useEffect(() => () => { held.current.forEach((h) => { h.marker.map = null }); held.current.clear() }, [])

  /* queue lines: the road in a thin line, the queued part in car-length dashes */
  useEffect(() => {
    if (!g) return
    const ink = css("--foreground")
    const lines = stations
      .filter((s) => (s.id === selectedId || zoom >= 14) && s.queue.cars && s.queue.phones >= MIN_PHONES)
      .flatMap((s) => {
        const road = new g.maps.Polyline({ map: g.map, path: s.queue.corridor, strokeColor: ink, strokeOpacity: 0.25, strokeWeight: 2, clickable: false })
        const queue = new g.maps.Polyline({
          map: g.map, path: slicePath(s.queue.corridor, s.queue.cars! * CAR_METRES), strokeOpacity: 0, clickable: false,
          icons: [{ icon: { path: "M 0,-1 0,1", strokeColor: ink, strokeOpacity: 1, strokeWeight: s.id === selectedId ? 5 : 3, scale: 3 }, offset: "0", repeat: "10px" }],
        })
        return [road, queue]
      })
    return () => lines.forEach((l) => l.setMap(null))
  }, [g, stations, selectedId, zoom])

  /* camera */
  useEffect(() => {
    if (!g || !view) return
    g.map.panTo(view.at)
    g.map.setZoom(view.zoom)
  }, [g, view])

  /* you, and a searched place */
  const you = useExtraMarker(g, user, "Your location")
  const searched = useExtraMarker(g, pin, pin?.name ?? "")

  /* drive time and route line, asked only when a station is chosen (each call is billed) */
  const target: LatLng | null = selected ? { lat: selected.lat, lng: selected.lng } : null
  useEffect(() => {
    if (!g || !selectedId || !target) return
    let live = true
    let lines: google.maps.Polyline[] = []
    ;(async () => {
      try {
        const { Route } = await lib("routes")
        const { routes } = await Route.computeRoutes({
          origin: user ?? CENTRE, destination: target, travelMode: "DRIVING", routingPreference: "TRAFFIC_AWARE",
          fields: ["path", "durationMillis", "distanceMeters"],
        })
        const r = routes?.[0]
        if (!live) return
        if (!r?.path || r.durationMillis == null || r.distanceMeters == null) return handlers.current.onEta(selectedId, "unavailable")
        const path = r.path.map((p) => ({ lat: p.lat, lng: p.lng }))
        lines = [
          new g.maps.Polyline({ map: g.map, path, strokeColor: css("--foreground"), strokeWeight: 8, clickable: false }),
          new g.maps.Polyline({ map: g.map, path, strokeColor: css("--gold"), strokeWeight: 4, zIndex: 2, clickable: false }),
        ]
        handlers.current.onEta(selectedId, { minutes: Math.max(1, Math.round(r.durationMillis / 60_000)), km: r.distanceMeters / 1000 })
      } catch {
        if (live) handlers.current.onEta(selectedId, "unavailable")
      }
    })()
    return () => { live = false; lines.forEach((l) => l.setMap(null)) }
    // coordinates, not the object, so polling does not repeat the request
  }, [g, selectedId, target?.lat, target?.lng, user])

  /* Google's own fuel stations. We have no live status for them and say so. */
  useEffect(() => {
    if (!g || !showPlaces) return
    let live = true
    const markers: google.maps.marker.AdvancedMarkerElement[] = []
    ;(async () => {
      try {
        const { Place } = await lib("places")
        const { places } = await Place.searchByText({
          textQuery: "fuel station", includedType: "gas_station", fields: ["displayName", "location"],
          locationRestriction: BOUNDS, maxResultCount: 20, region: "mw",
        })
        if (!live) return
        for (const p of places) {
          if (!p.location) continue
          const box = element("div", "flex flex-col items-center font-sans")
          box.append(
            element("span", "strong max-w-40 truncate border border-dashed border-foreground bg-card px-2 py-1 text-[11px] text-foreground", `${p.displayName ?? "Fuel station"}: no live status`),
            element("span", "h-2 w-px bg-foreground"),
          )
          const m = new g.marker.AdvancedMarkerElement({ map: g.map, position: p.location, title: `${p.displayName ?? "Fuel station"}, from Google. No live status.`, zIndex: 0 })
          m.append(box)
          markers.push(m)
        }
        handlers.current.onPlaces(markers.length)
      } catch {
        if (live) handlers.current.onPlaces("unavailable")
      }
    })()
    return () => { live = false; markers.forEach((m) => { m.map = null }) }
  }, [g, showPlaces])

  return (
    <>
      <div ref={el} className="absolute inset-0" />
      {you ? createPortal(<UserDot />, you) : null}
      {searched && pin ? createPortal(<SearchPin name={pin.name} />, searched) : null}
      {stations.map((s) => {
        const h = held.current.get(s.id)
        return h ? createPortal(<Pin station={s} selected={s.id === selectedId} />, h.host, s.id) : null
      })}
    </>
  )
}
