import { lazy, Suspense, useEffect } from "react"
import { Shell } from "./components/shell"
import { cx } from "./lib/cx"
import { go, useRoute } from "./lib/router"

/* Route-based code splitting. Google Maps code only loads with the map. */
const PAGES = {
  "": { title: "Know before you drive", Page: lazy(() => import("./pages/landing")) },
  home: { title: "Find fuel", Page: lazy(() => import("./pages/home")) },
  map: { title: "Map", Page: lazy(() => import("./pages/map")) },
  station: { title: "Station", Page: lazy(() => import("./pages/station")) },
  manager: { title: "Post status", Page: lazy(() => import("./pages/manager")) },
  alerts: { title: "Alerts", Page: lazy(() => import("./pages/alerts")) },
  me: { title: "You", Page: lazy(() => import("./pages/me")) },
}
const NotBuilt = lazy(() => import("./pages/not-built"))

/** Review tool only. Not part of the design; add ?clean to the address to hide it. */
function ReviewBar() {
  const { page, query } = useRoute()
  /* hidden on the live site; add ?review to the address to bring it back */
  if (!import.meta.env.DEV && !new URLSearchParams(window.location.search).has("review")) return null
  if (new URLSearchParams(window.location.search).has("clean")) return null
  const state = query.get("state") ?? "ready"
  const to = (p: string, s: string) => go(`#/${p}${s === "ready" ? "" : `?state=${s}`}`)
  const select = "min-h-11 border border-border bg-card px-2 text-small"
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b border-border bg-card px-4 py-1">
      <span className="text-small text-muted-foreground">Review:</span>
      <select aria-label="Review screen" className={select} value={page in PAGES ? page : ""} onChange={(e) => to(e.target.value, "ready")}>
        <option value="">Landing</option><option value="home">Home</option><option value="map">Map</option><option value="station">Station</option><option value="manager">Manager</option><option value="alerts">Alerts</option><option value="me">You</option>
      </select>
      <select aria-label="Review state" className={select} value={state} onChange={(e) => to(page, e.target.value)}>
        <option value="ready">Ready</option>{page === "home" ? <option value="calculating">First open</option> : null}
        <option value="loading">Loading</option><option value="empty">Empty</option><option value="error">Error</option><option value="noperm">No permission</option>
      </select>
    </div>
  )
}

export default function App() {
  const { page, id } = useRoute()
  const entry = PAGES[page as keyof typeof PAGES]

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${entry?.title ?? "Not found"} | Fuelwise`
  }, [page, id, entry])

  return (
    /* the map fills the screen exactly; other pages scroll */
    <div className={cx("flex flex-col", page === "map" ? "h-dvh" : "min-h-dvh")}>
      <ReviewBar />
      <Shell>
        <Suspense fallback={<div role="status" className="min-h-screen"><span className="sr-only">Loading</span></div>}>
          {entry ? <entry.Page key={`${page}/${id ?? ""}`} /> : <NotBuilt name="That page" />}
        </Suspense>
      </Shell>
    </div>
  )
}
