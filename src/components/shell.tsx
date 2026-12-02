/* App frame: text-only top bar, mobile bottom bar, footer and overlays. */
import { createContext, useCallback, useContext, useState, type ReactNode } from "react"
import { refresh, sendReport, useSnapshot } from "../lib/api"
import { cx } from "../lib/cx"
import { useRoute } from "../lib/router"
import { NAV, type NavItem } from "../nav"
import { DidYouGetFuel } from "./dialogs"
import { Footer } from "./footer"
import { ToastView, type Toast } from "./toast"

type Overlays = { toast: (t: Toast) => void; askFuel: (stationId?: string) => void }
const Ctx = createContext<Overlays>({ toast: () => {}, askFuel: () => {} })
export const useOverlays = () => useContext(Ctx)

const Badge = ({ n }: { n: number }) => (
  <span className="num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-teal-700 px-1 text-[11px] leading-none text-card">
    {n}<span className="sr-only"> nearby stations changed</span>
  </span>
)

export function Shell({ children }: { children: ReactNode }) {
  const { page } = useRoute()
  const { data } = useSnapshot()
  const [toast, setToast] = useState<(Toast & { key: number }) | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const show = useCallback((t: Toast) => setToast({ ...t, key: Date.now() }), [])
  const askFuel = useCallback((id?: string) => setAsking(id ?? ""), [])
  const closeToast = useCallback(() => setToast(null), [])
  const active = page === "station" ? "home" : page
  const changed = data?.changedNearby ?? 0
  const station = data?.stations.find((s) => s.id === asking) ?? data?.stations[0]
  const isMap = page === "map"

  const bar = (item: NavItem) => (
    <li key={item.id} className="flex">
      <a href={item.href} aria-current={active === item.id ? "page" : undefined}
        className={cx("press flex min-h-14 w-full flex-col items-center justify-center gap-0.5 border-t-2 text-[12px]", active === item.id ? "name border-teal-700 text-foreground" : "border-transparent text-muted-foreground")}>
        <span className="relative">
          <item.Icon size={22} />
          {item.id === "alerts" && changed ? <span className="absolute -top-1.5 -right-3"><Badge n={changed} /></span> : null}
        </span>
        {item.mobileLabel}
      </a>
    </li>
  )

  return (
    <Ctx.Provider value={{ toast: show, askFuel }}>
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus() }} className="sr-only bg-card p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      <header className="relative z-30 mx-3 mt-3 rounded-card bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4">
          <a href="#/" className="display flex min-h-11 items-center text-sub">Fuelwise</a>
          <nav aria-label="Main" className="hidden h-full md:block">
            <ul className="flex h-full gap-6">
              {NAV.links.map((l) => (
                <li key={l.id} className="flex">
                  <a href={l.href} aria-current={active === l.id ? "page" : undefined}
                    className={cx("press strong flex items-center gap-2 border-b-2", active === l.id ? "border-teal-700" : "border-transparent text-muted-foreground")}>
                    <l.Icon />{l.label}{l.id === "alerts" && changed ? <Badge n={changed} /> : null}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="ml-auto flex gap-1">
            {NAV.actions.map((a) => (
              <li key={a.id} className={a.id === "me" ? "hidden md:block" : ""}>
                <a href={a.href} aria-label={a.label} aria-current={active === a.id ? "page" : undefined}
                  className={cx("press flex size-11 items-center justify-center rounded-ctl", active === a.id ? "bg-teal-50 text-teal-700" : "")}><a.Icon size={20} /></a>
              </li>
            ))}
          </ul>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={cx("flex grow flex-col outline-none", isMap ? "relative min-h-0 overflow-hidden" : "")}>{children}</main>
      {page === "" ? <Footer /> : null}
      {/* keeps page content clear of the fixed bottom bar */}
      <div aria-hidden="true" className="h-[calc(57px+env(safe-area-inset-bottom))] shrink-0 md:hidden" />
      <nav aria-label="Main, mobile" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {bar(NAV.links[0])}
          {bar(NAV.links[1])}
          <li className="flex">
            <button type="button" onClick={() => askFuel()} className="press name m-1 flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-ctl bg-foreground text-[12px] text-card"><NAV.report.Icon size={20} />{NAV.report.label}</button>
          </li>
          {bar(NAV.links[2])}
          {bar(NAV.me)}
        </ul>
      </nav>
      <div aria-live="polite" className={cx("pointer-events-none fixed inset-x-4 z-40 mx-auto max-w-sm md:right-6 md:bottom-6 md:left-auto md:mx-0 md:w-96",
        page === "station" || page === "manager" ? "bottom-[calc(140px+env(safe-area-inset-bottom))]" : isMap ? "top-28 md:top-auto" : "bottom-[calc(72px+env(safe-area-inset-bottom))]")}>
        {toast ? <ToastView key={toast.key} toast={toast} onClose={closeToast} /> : null}
      </div>
      <DidYouGetFuel open={asking !== null} station={station?.name ?? ""} onClose={() => setAsking(null)}
        onSend={(outcome, litres) => {
          if (!station) return
          sendReport({ stationId: station.id, outcome, litres })
            .then(() => { show({ title: "Thanks for telling us", line: "Your answer helps drivers nearby." }); void refresh() })
            .catch(() => show({ title: "Not sent", line: "Check your connection and try again." }))
        }} />
    </Ctx.Provider>
  )
}
