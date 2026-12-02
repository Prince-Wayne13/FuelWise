import { QueueStrip } from "../components/queue-strip"
import { useOverlays } from "../components/shell"
import { IconBell, IconBellRing, IconChevronDown } from "../components/icons"
import { toggleWatch, useMe } from "../lib/me"
import { LoadingBlock } from "../components/loader"
import { StateBlock } from "../components/states"
import { meta } from "../components/station"
import { Button, Fact, StatusTag } from "../components/ui"
import { cx } from "../lib/cx"
import { useSnapshot } from "../lib/api"
import { ago, chance, confidence, queueCars, waitRange } from "../lib/estimate"
import { place, useLocation } from "../lib/geo"
import { clearForcedState, go, useRoute } from "../lib/router"
import { FUEL_LABEL } from "../lib/status"

export default function StationPage() {
  const { state, data, retry, reason } = useSnapshot()
  const me = useMe()
  const { id } = useRoute()
  const { askFuel } = useOverlays()
  const loc = useLocation()
  const reset = () => { clearForcedState(); void retry() }
  if (state === "noperm") return <StateBlock title="Location is off" line="Allow location near stations to see distance and queue." button="Allow near stations" onClick={reset} />
  if (state === "error") return <StateBlock title="Couldn’t load this station" line={reason ?? "Check your connection and try again."} button="Try again" onClick={reset} />
  if (state === "empty") return <StateBlock title="Nothing posted yet" line="This station has not posted anything." button="See other stations" onClick={() => go("#/home")} />
  if (state === "loading" || !data) return <LoadingBlock label="Loading station" />
  const all = place(data.stations, loc.pos)
  const s = all.find((x) => x.id === id)
  if (!s) return <StateBlock title="Station not found" line="That station isn’t in the list." button="See all stations" onClick={() => go("#/home")} />
  const watching = me.watching.includes(s.id)
  const c = chance({ pct: s.chance.pct, phones: s.queue.phones })
  const cars = queueCars(s.queue.cars, s.queue.phones)
  const wait = waitRange(s.queue.waitMin, s.queue.phones)
  const others = all.filter((o) => o.id !== s.id && o.status !== "out").sort((a, b) => a.km - b.km).slice(0, 3)
  const basis = `${s.queue.phones} phones, ${ago(s.queue.updatedMin)}`

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-3 pt-4">
        <a href="#/home" className="press strong inline-flex min-h-11 items-center text-small underline underline-offset-4">All stations</a>
        <div className="mt-2 flex items-center justify-between gap-4"><StatusTag status={s.status} />
          <button type="button" aria-pressed={watching} onClick={() => toggleWatch(s.id)} className={cx("press strong flex min-h-11 items-center gap-2 rounded-full border px-4 text-small", watching ? "border-teal-700 bg-teal-700 text-card" : "border-border bg-card")}>
            {watching ? <IconBellRing /> : <IconBell />}{watching ? "Watching" : "Watch this station"}
          </button></div>
        <h1 className="display mt-3 text-title uppercase">{s.name}</h1>
        <p className="mt-2 text-muted-foreground">{meta(s)}</p>
        <div className="mt-6 grid grid-cols-3 gap-2">
          {[["Queue", cars ?? "–", "cars"], ["Wait", wait ?? "–", "min"], ["Chance", c.level, c.percent ?? "few phones"]].map(([l, v, u]) => (
            <div key={l} className="rounded-card bg-card p-3"><p className="text-small text-muted-foreground">{l}</p><p className="num text-[28px] leading-tight">{v}</p><p className="text-small">{u}</p></div>
          ))}
        </div>
        <div className="panel mt-2 p-4"><QueueStrip cars={s.queue.cars} phones={s.queue.phones} />
          <p className="mt-3 text-small text-muted-foreground">{cars ? basis : confidence(s.queue.phones)}.{s.queue.road ? ` ${s.queue.road}.` : ""}</p></div>
      </div>

      <div className="mx-auto grid w-full max-w-3xl gap-10 px-3 py-10 pb-32 md:pb-10">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="f-h"><h2 id="f-h" className="text-heading">Fuel types</h2>
            <ul className="mt-2 rounded-card bg-card px-4">{s.fuels.map((f) => <li key={f.type} className="flex min-h-14 items-center justify-between border-b last:border-0"><span>{FUEL_LABEL[f.type]}</span><StatusTag status={f.status} /></li>)}</ul></section>
          <section aria-labelledby="s-h"><h2 id="s-h" className="text-heading">Supply and hours</h2>
            <dl className="mt-2 rounded-card bg-card px-4 [&>div:last-child]:border-0">
              <Fact label="Next delivery" value={s.nextDelivery?.when ?? "Not announced"} note={s.nextDelivery ? `From: ${s.nextDelivery.source}` : undefined} />
              <Fact label="Last delivery" value={s.lastDelivery?.when ?? "No record"} note={s.lastDelivery ? `From: ${s.lastDelivery.source}` : undefined} />
              <Fact label="Limit per car" value={s.rationLitres ? `${s.rationLitres} litres` : "No limit posted"} />
              <Fact label="Opening hours" value={s.hours} note={s.openNow === null ? undefined : s.openNow ? "Open now" : "Closed now"} />
              <Fact label="Busy times" value={s.busyHint} />
            </dl></section>
          <details className="rounded-card bg-card px-4">
            <summary className="strong flex min-h-14 items-center justify-between">Why this estimate<IconChevronDown className="text-muted-foreground" /></summary>
            <ul className="pb-3">{s.chance.why.map((w) => <li key={w} className="border-t py-2 text-muted-foreground">{w}</li>)}</ul>
          </details>
        </div>
        <aside className="flex flex-col gap-10">
          {/* phones: fixed above the bottom bar */}
          <div className="fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-20 grid grid-cols-2 gap-2 border-t bg-card p-3 md:static md:grid-cols-[1fr_1fr_auto] md:border-0 md:bg-transparent md:p-0">
            <Button onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=driving`, "_blank", "noreferrer")}>Directions</Button>
            <Button variant="line" onClick={() => askFuel(s.id)}>Did you get fuel?</Button>
            <a href="#/map" className="press strong hidden min-h-11 items-center px-2 underline underline-offset-4 md:flex">On the map</a>
          </div>
          <section aria-labelledby="c-h"><h2 id="c-h" className="text-sub">Compare before you go</h2>
            <ul className="mt-2">{others.map((o) => <li key={o.id} className="mb-2"><a href={`#/station/${o.id}`} className="press flex min-h-16 items-center justify-between gap-4 rounded-card bg-card p-4"><span><span className="name block">{o.name}</span><span className="text-small text-muted-foreground">{o.away}</span></span><StatusTag status={o.status} /></a></li>)}</ul></section>
        </aside>
      </div>
    </>
  )
}
