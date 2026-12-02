/* Phone bottom sheet with three stops. Drag the handle, or press it to step through. */
import { useRef, useState, type ReactNode } from "react"
import { cx } from "../lib/cx"

export type Snap = "peek" | "half" | "full"
export const SNAPS: Snap[] = ["peek", "half", "full"]
export const snapHeight = (snap: Snap, room: number) => (snap === "peek" ? 148 : snap === "half" ? Math.round(room * 0.56) : room - 8)

export function Sheet({ snap, onSnap, room, children }: { snap: Snap; onSnap: (s: Snap) => void; room: number; children: ReactNode }) {
  const [live, setLive] = useState<number | null>(null)
  const start = useRef<{ y: number; h: number; moved: boolean } | null>(null)
  const height = live ?? snapHeight(snap, room)

  return (
    <section aria-label="Stations" className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-card bg-card shadow-float"
      style={{ height, transition: live === null ? "height 220ms cubic-bezier(0.23,1,0.32,1)" : "none" }}>
      <button type="button" className="flex h-11 w-full shrink-0 touch-none items-center justify-center"
        aria-label={`Station panel, ${snap}. Press to resize.`}
        onClick={() => { if (!start.current?.moved) onSnap(SNAPS[(SNAPS.indexOf(snap) + 1) % SNAPS.length]); start.current = null }}
        onPointerDown={(e) => { start.current = { y: e.clientY, h: height, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => {
          const s = start.current
          if (!s || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          if (Math.abs(e.clientY - s.y) > 6) s.moved = true
          if (s.moved) setLive(Math.min(room - 8, Math.max(96, s.h + s.y - e.clientY)))
        }}
        onPointerUp={() => {
          if (live === null) return
          onSnap(SNAPS.reduce((best, s) => (Math.abs(snapHeight(s, room) - live) < Math.abs(snapHeight(best, room) - live) ? s : best)))
          setLive(null)
        }}
        onPointerCancel={() => setLive(null)}>
        <span aria-hidden="true" className="h-1 w-12 rounded-full bg-border" />
      </button>
      {/* at the small stop only the first lines show */}
      <div className={cx("min-h-0 grow px-4", snap === "peek" && live === null ? "overflow-hidden" : "overflow-y-auto")}>{children}</div>
    </section>
  )
}
