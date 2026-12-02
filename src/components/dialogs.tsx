/* Native <dialog> gives the focus trap, Escape and backdrop with no dependency. */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { LIMITS } from "../../shared/contract.ts"
import { cx } from "../lib/cx"
import { Button, Segments } from "./ui"

export function Modal({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className={cx("rise mx-auto mt-auto mb-0 w-full max-w-md rounded-t-card bg-card md:mb-auto md:rounded-card", className)}>
      {open ? <div className="p-6 pb-[calc(24px+env(safe-area-inset-bottom))]">{children}</div> : null}
    </dialog>
  )
}

export function ConfirmDialog({ open, title, line, confirm, onConfirm, onClose }: { open: boolean; title: string; line: string; confirm: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label={title} className="max-md:max-w-none">
      <h2 className="text-heading">{title}</h2>
      <p className="mt-2 text-muted-foreground">{line}</p>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button variant="line" onClick={onClose}>Cancel</Button>
        <Button onClick={() => { onConfirm(); onClose() }}>{confirm}</Button>
      </div>
    </Modal>
  )
}

export type FuelAnswer = "yes" | "no" | "rationed"
export function DidYouGetFuel({ open, station, onClose, onSend }: { open: boolean; station: string; onClose: () => void; onSend: (a: FuelAnswer, litres?: number) => void }) {
  const [answer, setAnswer] = useState<FuelAnswer | null>(null)
  const [litres, setLitres] = useState<number | null>(null)
  useEffect(() => { if (open) { setAnswer(null); setLitres(null) } }, [open])
  const ready = answer !== null && (answer !== "rationed" || litres !== null)
  return (
    <Modal open={open} onClose={onClose} label="Did you get fuel?">
      <div className="flex items-start justify-between gap-4">
        <h2 className="display text-heading">Did you get fuel?</h2>
        <button type="button" onClick={onClose} className="press strong min-h-11 shrink-0 text-small underline underline-offset-4">Close</button>
      </div>
      <p className="mt-2 text-muted-foreground">{station}</p>
      <Segments className="mt-6" name="answer" label="Your answer" value={answer} onChange={setAnswer}
        options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "rationed", label: "Rationed" }]} />
      {answer === "rationed" ? (
        <>
          <p aria-hidden="true" className="mt-4 mb-2 text-small text-muted-foreground">Limit per car</p>
          <Segments name="litres" label="Limit per car" value={litres} onChange={setLitres} options={LIMITS.map((l) => ({ value: l, label: `${l} L` }))} />
        </>
      ) : null}
      <Button className="mt-6 w-full" disabled={!ready} onClick={() => { onSend(answer!, litres ?? undefined); onClose() }}>Send answer</Button>
    </Modal>
  )
}
