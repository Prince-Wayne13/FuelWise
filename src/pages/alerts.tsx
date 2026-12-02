import { IconBell, IconBellRing } from "../components/icons"
import { LoadingBlock } from "../components/loader"
import { useOverlays } from "../components/shell"
import { StateBlock } from "../components/states"
import { meta } from "../components/station"
import { StatusTag } from "../components/ui"
import { useSnapshot } from "../lib/api"
import { cx } from "../lib/cx"
import { place, requestLocation, useLocation, type Placed } from "../lib/geo"
import { toggleWatch, useMe } from "../lib/me"
import { clearForcedState } from "../lib/router"
import { STATUS } from "../lib/status"

function AlertRow({ s, watching }: { s: Placed; watching: boolean }) {
  const { toast } = useOverlays()
  const short = s.name.replace(/ Station$/, "")
  return (
    <article className="relative mb-2 flex items-center gap-4 rounded-card bg-card p-4">
      <div className="min-w-0 grow">
        <StatusTag status={s.status} />
        <h3 className="mt-2"><a href={`#/station/${s.id}`} className="name text-left text-body after:absolute after:inset-0">{s.name}</a></h3>
        <p className="text-small text-muted-foreground">{short}: {STATUS[s.status].label}. {meta(s)}</p>
      </div>
      <button type="button" aria-pressed={watching} aria-label={watching ? `Stop watching ${s.name}` : `Watch ${s.name}`}
        onClick={() => { toggleWatch(s.id); toast(watching ? { title: "Stopped watching", line: `You will not see ${short} first any more.` } : { title: "Watching", line: `${short} now shows first on this page.` }) }}
        className={cx("press relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border", watching ? "border-teal-700 bg-teal-700 text-card" : "border-border bg-card")}>
        {watching ? <IconBellRing /> : <IconBell />}
      </button>
    </article>
  )
}

export default function Alerts() {
  const { state, data, stale, retry, reason } = useSnapshot()
  const me = useMe()
  const loc = useLocation()
  const reset = () => { clearForcedState(); void retry() }

  if (state === "noperm") return <StateBlock title="Location is off" line="Allow location near stations to see which changes are close to you." button="Allow near stations" onClick={() => { requestLocation(); reset() }} />
  if (state === "error") return <StateBlock title="Couldn’t load alerts" line={reason ?? "Check your connection and try again."} button="Try again" onClick={reset} />
  if (state === "empty") return <StateBlock title="Nothing to tell you yet" line="No station has posted yet." button="Check again" onClick={reset} />
  if (state === "loading" || !data) return <LoadingBlock label="Loading alerts" />

  const all = place(data.stations, loc.pos)
  const watched = all.filter((s) => me.watching.includes(s.id)).sort((a, b) => (a.updatedMin < 0 ? 1e9 : a.updatedMin) - (b.updatedMin < 0 ? 1e9 : b.updatedMin))
  const latest = all.filter((s) => !me.watching.includes(s.id) && s.updatedMin >= 0).sort((a, b) => a.updatedMin - b.updatedMin).slice(0, 6)

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pt-8 pb-8">
      <h1 className="display text-title uppercase">Alerts</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        {data.changedNearby
          ? `${data.changedNearby} ${data.changedNearby === 1 ? "station has" : "stations have"} changed near you.`
          : "Nothing has changed near you."}
        {stale ? " Saved copy; you may be offline." : ""}
      </p>

      {data.alert ? (
        <a href={`#/station/${data.alert.stationId}`} className="press mt-4 block rounded-card bg-low-tint p-4 text-low-text">
          <span className="strong">{data.alert.title}</span> <span className="text-small">{data.alert.line}</span>
        </a>
      ) : null}

      <section aria-labelledby="w-h" className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 id="w-h" className="text-heading">Stations you watch</h2>
          <span className="text-small text-muted-foreground">{watched.length} watched</span>
        </div>
        {watched.length ? (
          <ul className="mt-3">{watched.map((s) => <li key={s.id}><AlertRow s={s} watching /></li>)}</ul>
        ) : (
          <div className="panel mt-3 flex items-start gap-3 p-4 text-muted-foreground">
            <IconBell className="mt-0.5 shrink-0" />
            <p>You are not watching any station yet. Open a station and tap the bell, and it will show here first.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="l-h" className="mt-10">
        <h2 id="l-h" className="text-heading">Latest from stations</h2>
        <p className="my-3 text-small text-muted-foreground">Newest posts first. Alerts appear here while Fuelwise is open.</p>
        <ul>{latest.map((s) => <li key={s.id}><AlertRow s={s} watching={false} /></li>)}</ul>
        {!latest.length ? <p className="text-muted-foreground">No other station has posted yet. When a station manager posts, it shows here.</p> : null}
      </section>
    </div>
  )
}
