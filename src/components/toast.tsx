import { useEffect } from "react"
import { cx } from "../lib/cx"
import { type Status } from "../lib/status"
import { Mark } from "./ui"

export type Toast = { title: string; line: string; status?: Status }

export function ToastView({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div className={cx("rise pointer-events-auto flex items-start gap-4 rounded-card bg-card p-4 shadow-float")}>
      <div className="grow">
        <p className="strong flex items-center gap-2">{toast.status ? <Mark status={toast.status} /> : null}{toast.title}</p>
        <p className="text-small text-muted-foreground">{toast.line}</p>
      </div>
      <button type="button" onClick={onClose} className="press strong -my-2 min-h-11 text-small underline underline-offset-4">Close</button>
    </div>
  )
}
