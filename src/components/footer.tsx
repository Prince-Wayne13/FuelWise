import { NAV } from "../nav"
import { IconFuel } from "./icons"

export function Footer() {
  const link = "press flex min-h-11 items-center"
  return (
    <footer className="deep mx-3 mb-3 rounded-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div><IconFuel size={32} className="text-teal-500" /><p className="display mt-4 text-heading">Skip the wasted trip.</p><p className="mt-2 text-muted-foreground">Check first. Then drive.</p></div>
        <nav aria-label="Footer, drivers"><h2 className="mb-1 text-small text-muted-foreground">Drivers</h2><ul>{NAV.links.map((l) => <li key={l.label}><a className={link} href={l.href}>{l.label}</a></li>)}</ul></nav>
        <nav aria-label="Footer, stations"><h2 className="mb-1 text-small text-muted-foreground">Station managers</h2><ul><li><a className={link} href="#/manager">Post status</a></li></ul></nav>
        <p className="text-small text-muted-foreground md:col-span-3">© 2026 Fuelwise. Stations come from Google Maps. Prices and posts are demo data.</p>
      </div>
    </footer>
  )
}
