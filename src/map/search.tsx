/* One search box: our stations first, then places from Google (Places API, New). */
import { useEffect, useId, useRef, useState } from "react"
import type { LatLng } from "../../shared/contract.ts"
import { cx } from "../lib/cx"
import { BOUNDS, type Placed } from "../lib/geo"
import { lib } from "./loader"

export type Found = { id: string; title: string; detail: string } & ({ stationId: string } | { locate: () => Promise<LatLng | null> })

export function Search({ stations, google, onPick }: { stations: Placed[]; google: boolean; onPick: (f: Found) => void }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [places, setPlaces] = useState<Found[]>([])
  const [failed, setFailed] = useState(false)
  const [at, setAt] = useState(0)
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(null)
  const id = useId()
  const text = q.trim().toLowerCase()

  const mine: Found[] = text
    ? stations.filter((s) => `${s.name} ${s.area}`.toLowerCase().includes(text)).slice(0, 5)
      .map((s) => ({ id: s.id, title: s.name, detail: `Station in ${s.area}`, stationId: s.id }))
    : []

  useEffect(() => {
    if (!google || text.length < 3) { setPlaces([]); return }
    let live = true
    const wait = setTimeout(async () => {
      try {
        const { AutocompleteSuggestion, AutocompleteSessionToken } = await lib("places")
        token.current ??= new AutocompleteSessionToken()
        const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: text, sessionToken: token.current, includedRegionCodes: ["mw"], locationRestriction: BOUNDS,
        })
        if (!live) return
        setFailed(false)
        setPlaces(suggestions.slice(0, 5).flatMap((s) => {
          const p = s.placePrediction
          if (!p) return []
          return [{
            id: p.placeId, title: p.mainText?.text ?? p.text.text, detail: p.secondaryText?.text ?? "Place",
            locate: async () => {
              const place = p.toPlace()
              await place.fetchFields({ fields: ["location"] })
              token.current = null /* a session ends with the details request */
              return place.location ? { lat: place.location.lat(), lng: place.location.lng() } : null
            },
          }]
        }))
      } catch { if (live) { setPlaces([]); setFailed(true) } }
    }, 250)
    return () => { live = false; clearTimeout(wait) }
  }, [text, google])

  const results = [...mine, ...places]
  const show = open && text.length > 0
  const pick = (f: Found) => { onPick(f); setQ("stationId" in f ? "" : f.title); setOpen(false) }

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <input type="search" role="combobox" aria-label="Search stations or places" aria-expanded={show} aria-controls={id} aria-autocomplete="list"
        aria-activedescendant={show && results[at] ? `${id}-${at}` : undefined}
        placeholder={google ? "Search stations or places" : "Search stations or areas"} value={q} className="field"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setAt(0) }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setAt((n) => Math.min(results.length - 1, n + 1)) }
          if (e.key === "ArrowUp") { e.preventDefault(); setAt((n) => Math.max(0, n - 1)) }
          if (e.key === "Enter" && show && results[at]) { e.preventDefault(); pick(results[at]) }
          if (e.key === "Escape") setOpen(false)
        }} />
      <ul id={id} role="listbox" aria-label="Results" hidden={!show} className="absolute inset-x-0 top-full z-40 max-h-80 overflow-auto rounded-card bg-card shadow-float">
        {results.map((r, i) => (
          <li key={r.id} id={`${id}-${i}`} role="option" aria-selected={i === at}>
            <button type="button" tabIndex={-1} onClick={() => pick(r)} onMouseEnter={() => setAt(i)}
              className={cx("flex min-h-14 w-full flex-col justify-center border-b border-border px-4 text-left", i === at ? "bg-teal-50" : "")}>
              <span className="strong">{r.title}</span><span className="text-small text-muted-foreground">{r.detail}</span>
            </button>
          </li>
        ))}
        {!results.length ? <li className="px-4 py-3 text-muted-foreground">Nothing matches “{q.trim()}”.</li> : null}
        {failed ? <li className="px-4 py-3 text-small text-muted-foreground">Google place search is unavailable.</li> : null}
        {places.length ? <li className="px-4 py-2 text-small text-muted-foreground" translate="no">Places from Google Maps</li> : null}
      </ul>
    </div>
  )
}
