import { CutoutCard } from "../components/cutout-card"
import { FuelBudget } from "../components/fuel-budget"
import { Directions, meta } from "../components/station"
import { LoadingBlock } from "../components/loader"
import { ButtonLink, StatusTag } from "../components/ui"
import { useSnapshot } from "../lib/api"
import { place } from "../lib/geo"
import { clearForcedState, go } from "../lib/router"
import { STATUS } from "../lib/status"
import { STATUSES } from "../../shared/contract.ts"

const HOW = ["The station posts its status.", "Phones count the queue.", "You see your chance, and how sure we are.", "You tell us if you got fuel."]

export default function Landing() {
  const { state, data, retry } = useSnapshot()
  const s = place(data?.stations ?? [], null).sort((a, b) => a.km - b.km)[0]
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-6">
      <section className="teal mt-3 grid gap-8 rounded-card p-6 md:grid-cols-[1.3fr_1fr] md:items-center md:p-12">
        <div>
          <h1 className="display text-hero">Know before you drive.</h1>
          <p className="mt-4 max-w-md text-sub">See which stations have fuel before you join a queue.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <ButtonLink href="#/map">Find fuel</ButtonLink>
            <ButtonLink variant="text" href="#/manager">I run a station</ButtonLink>
          </div>
        </div>
        <div>
          {state === "error" ? (
            <div role="status" className="panel p-4 text-foreground"><p>We couldn’t load stations.</p><button className="strong mt-2 min-h-11 underline underline-offset-4" onClick={() => { clearForcedState(); void retry() }}>Try again</button></div>
          ) : !s ? <LoadingBlock label="Loading a station" className="py-10 text-card" /> : (
            <CutoutCard as="article" className="text-foreground" mediaClassName="h-20" media={<div className="size-full bg-teal-100" />}
              notch={<StatusTag status={s.status} />} action={<Directions station={s} />}
              title={<h2 className="name text-sub">{s.name}</h2>} description={meta(s)} />
          )}
          <p className="mt-2 text-small">A station from Google Maps. Its fuel status appears when the station posts.</p>
        </div>
      </section>

      <div className="mx-auto mt-12 grid max-w-3xl gap-12">
        <section aria-labelledby="k-h"><h2 id="k-h" className="text-section">Read it in half a second</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">{STATUSES.map((k) => <li key={k} className="rounded-card bg-card p-4"><StatusTag status={k} /><p className="mt-2 text-small text-muted-foreground">{STATUS[k].meaning}</p></li>)}</ul></section>
        <section aria-labelledby="h-h"><h2 id="h-h" className="text-section">How it works</h2>
          <ol className="mt-4 rounded-card bg-card px-4">{HOW.map((t, i) => <li key={t} className="flex gap-4 border-b py-3 last:border-0"><span aria-hidden="true" className="num text-muted-foreground">{i + 1}</span>{t}</li>)}</ol></section>
        <section aria-labelledby="b-h"><h2 id="b-h" className="text-section">How far does your money go?</h2>
          <div className="panel mt-4 p-4 md:p-6">{!data ? <LoadingBlock label="Loading prices" className="py-16" /> : <FuelBudget prices={data.prices} onFind={(f) => go(`#/home?fuel=${f}`)} />}</div></section>
      </div>
    </div>
  )
}
