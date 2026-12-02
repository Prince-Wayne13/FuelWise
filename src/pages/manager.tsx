import { useState } from "react"
import { FUELS, LIMITS, STATUSES, type FuelType, type Status } from "../../shared/contract.ts"
import { ConfirmDialog } from "../components/dialogs"
import { QueueStrip } from "../components/queue-strip"
import { useOverlays } from "../components/shell"
import { LoadingBlock } from "../components/loader"
import { StateBlock } from "../components/states"
import { Button, Segments, StatusTag } from "../components/ui"
import { postDelivery, postStatus, setPump, useSnapshot } from "../lib/api"
import { cx } from "../lib/cx"
import { setMe, useMe } from "../lib/me"
import { ago, confidence, queueCars, waitRange } from "../lib/estimate"
import { clearForcedState, go } from "../lib/router"
import { FUEL_LABEL, STATUS } from "../lib/status"
import type { Station } from "../../shared/contract.ts"

function Console({ s }: { s: Station }) {
  const { toast } = useOverlays()
  const [fuel, setFuel] = useState<FuelType | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [limit, setLimit] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<"out" | "delivery" | null>(null)
  const [busy, setBusy] = useState(false)
  const ready = fuel !== null && status !== null
  const fail = () => toast({ title: "Not sent", line: "You are offline or the server did not answer. Try again." })

  const post = async () => {
    if (!ready || busy) return
    setBusy(true)
    try {
      await postStatus(s.id, { fuel, status, limit })
      toast({ title: `${FUEL_LABEL[fuel]}: ${STATUS[status].label}`, line: limit ? `Posted with a ${limit} litre limit.` : "Posted to drivers.", status })
      setFuel(null); setStatus(null); setLimit(null)
    } catch { fail() } finally { setBusy(false) }
  }
  const cars = queueCars(s.queue.cars, s.queue.phones), wait = waitRange(s.queue.waitMin, s.queue.phones)

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-3 pt-8">
        <h1 className="display text-title uppercase">Post status</h1>
        <p className="mt-2 text-muted-foreground">{s.name}</p>
        <div className="panel mt-6 p-4">
          <div className="flex gap-10"><div><p className="text-small text-muted-foreground">Cars</p><p className="num text-figure">{cars ?? "–"}</p></div><div><p className="text-small text-muted-foreground">Wait, min</p><p className="num text-figure">{wait ?? "–"}</p></div></div>
          <div className="mt-4"><QueueStrip cars={s.queue.cars} phones={s.queue.phones} /></div>
          <p className="mt-2 text-small text-muted-foreground">{confidence(s.queue.phones)}. Updated {ago(s.queue.updatedMin)}.{s.queue.cars && s.queue.cars * 6.5 > 100 ? " The queue may block the road." : ""}</p>
        </div>
      </div>

      <form className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-3 py-10 pb-32 md:pb-10" onSubmit={(e) => { e.preventDefault(); if (status === "out") setConfirm("out"); else void post() }}>
        <section aria-labelledby="fu-h"><h2 id="fu-h" className="text-heading mb-3">Fuel type</h2>
          <Segments name="fuel" label="Fuel type" value={fuel} onChange={setFuel} options={FUELS.map((f) => ({ value: f, label: FUEL_LABEL[f] }))} />
          <ul className="mt-3 flex gap-6 text-small text-muted-foreground">{s.fuels.map((f) => <li key={f.type} className="flex items-center gap-2">Now: {FUEL_LABEL[f.type]} <StatusTag status={f.status} /></li>)}</ul></section>
        <section aria-labelledby="st-h"><h2 id="st-h" className="text-heading mb-3">Status</h2>
          <div role="radiogroup" aria-labelledby="st-h" className="grid gap-2">
            {STATUSES.map((k) => (
              <label key={k} className={cx("flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-card border-2 bg-card px-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", status === k ? "border-teal-700" : "border-transparent")}>
                <input type="radio" name="status" className="sr-only" checked={status === k} onChange={() => setStatus(k)} />
                <span><StatusTag status={k} /><span className="mt-1 block text-small text-muted-foreground">{STATUS[k].manager}</span></span>
                <span aria-hidden="true" className={cx("size-4 rounded-full border border-foreground", status === k ? "bg-teal-700" : "")} />
              </label>
            ))}
          </div></section>
        <section aria-labelledby="li-h"><h2 id="li-h" className="text-heading mb-3">Limit per car <span className="strong text-small text-muted-foreground">Optional</span></h2>
          <Segments name="limit" label="Limit per car" value={limit ?? 0} onChange={(v) => setLimit(v === 0 ? null : v)} options={[{ value: 0, label: "None" }, ...LIMITS.map((l) => ({ value: l, label: `${l} L` }))]} /></section>
        <div className="fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-20 border-t bg-card p-3 md:static md:border-0 md:bg-transparent md:p-0">
          <Button type="submit" disabled={!ready || busy} className="w-full">{busy ? "Posting…" : ready ? `Post: ${FUEL_LABEL[fuel]} ${STATUS[status].label}` : "Pick fuel and status"}</Button>
        </div>
        <section aria-labelledby="pu-h"><h2 id="pu-h" className="text-heading">Pumps</h2>
          {s.pumps.length ? <ul className="mt-2 rounded-card bg-card px-4">{s.pumps.map((p) => (
            <li key={p.id} className="flex min-h-16 items-center justify-between gap-4 border-b last:border-0">
              <span><span className="block">{p.name}</span><span className="text-small text-muted-foreground">{FUEL_LABEL[p.type]}</span></span>
              <button type="button" aria-pressed={p.open} aria-label={`${p.name}, ${p.open ? "open" : "closed"}. Press to change.`} onClick={() => setPump(s.id, p.id, !p.open).catch(fail)}
                className={cx("press strong min-h-11 min-w-24 rounded-ctl border px-4", p.open ? "border-teal-700 bg-teal-700 text-card" : "border-border bg-card")}>{p.open ? "Open" : "Closed"}</button>
            </li>))}</ul> : <p className="mt-2 text-muted-foreground">Your pumps show here after your first post.</p>}</section>
        <Button variant="line" className="self-start" onClick={() => setConfirm("delivery")}>Delivery arrived</Button>
      </form>
      <ConfirmDialog open={confirm === "out"} title="Post “Out”?" line={`Drivers will see no ${fuel ?? "fuel"} here until you post again.`} confirm="Post" onConfirm={() => void post()} onClose={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === "delivery"} title="Delivery arrived?" line="Drivers will be told fuel has been delivered." confirm="Yes, it’s here"
        onConfirm={() => postDelivery(s.id).then(() => toast({ title: "Delivery reported", line: "Now post the fuel status." })).catch(fail)} onClose={() => setConfirm(null)} />
    </>
  )
}

function Pick({ stations }: { stations: Station[] }) {
  const [q, setQ] = useState("")
  const text = q.trim().toLowerCase()
  const list = stations.filter((s) => !text || `${s.name} ${s.area}`.toLowerCase().includes(text)).slice(0, 30)
  return (
    <div className="mx-auto w-full max-w-3xl px-3 pt-8 pb-10">
      <h1 className="display text-title uppercase">Post status</h1>
      <p className="mt-3 max-w-md text-muted-foreground">Which station do you run? Pick it from the stations on Google Maps.</p>
      <input type="search" aria-label="Search stations" placeholder="Search by name or area" value={q} onChange={(e) => setQ(e.target.value)} className="field mt-4" />
      <ul className="mt-3">
        {list.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => setMe({ manages: s.id })} className="press mb-2 flex min-h-16 w-full flex-col justify-center rounded-card bg-card px-4 text-left">
              <span className="name">{s.name}</span><span className="text-small text-muted-foreground">{s.area}</span>
            </button>
          </li>
        ))}
      </ul>
      {!list.length ? <p className="py-6 text-muted-foreground">No station matches that.</p> : null}
      <p className="mt-4 text-small text-muted-foreground">In this demo anyone can pick any station. A real version checks that you manage it first.</p>
    </div>
  )
}

export default function Manager() {
  const { state, data, retry, reason } = useSnapshot()
  const me = useMe()
  const reset = () => { clearForcedState(); void retry() }
  if (state === "noperm") return <StateBlock title="Managers only" line="Only verified station managers can post status." button="Back to stations" onClick={() => go("#/home")} />
  if (state === "error") return <StateBlock title="Couldn’t load your station" line={reason ?? "Check your connection and try again."} button="Try again" onClick={reset} />
  if (state === "empty") return <StateBlock title="No stations found" line="Google did not list any stations." button="Check again" onClick={reset} />
  if (state === "loading" || !data) return <LoadingBlock label="Loading your station" />
  const mine = data.stations.find((s) => s.id === me.manages)
  if (!mine) return <Pick stations={data.stations} />
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-3 pt-4">
        <button type="button" onClick={() => setMe({ manages: null })} className="press strong min-h-11 text-small underline underline-offset-4">Not your station? Choose another</button>
      </div>
      <Console key={mine.id} s={mine} />
    </>
  )
}
