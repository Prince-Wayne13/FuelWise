/* VAULT PIECE: Cutout card (signature). Restyled to brief section 2 and the Fuelwise landing layout:
   radius 24 -> 8, status moved to a bottom-left notch (radius 6), action moved into a carved
   bottom-right tab, pill action -> round ink button, footer/description slots trimmed. */
import type { ReactNode } from "react"
import { cx } from "../lib/cx"

/** Inverse corner, filled with currentColor. Same path as the vault source, 8px to match the card. */
function Corner({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" className={cx("absolute", className)} width={8} height={8} viewBox="0 0 30 30" style={{ width: 8, height: 8 }}>
      <path d="M30 0V30H0A30 30 0 0 0 30 0Z" fill="currentColor" />
    </svg>
  )
}

export type CutoutCardProps = {
  media: ReactNode
  mediaClassName?: string
  /** Bottom-left notch of the media area. */
  notch?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Bottom-right carved tab. */
  action?: ReactNode
  as?: "article" | "header"
  className?: string
}

export function CutoutCard({ media, mediaClassName = "h-28", notch, title, description, action, as: Tag = "article", className }: CutoutCardProps) {
  return (
    <Tag className={cx("relative flex w-full flex-col overflow-hidden rounded-card bg-card text-card-foreground ", className)}>
      <div className={cx("relative w-full", mediaClassName)}>
        {media}
        {notch ? (
          <div className="absolute bottom-0 left-0 z-10 rounded-tr-ctl bg-card pt-2 pr-2 pl-2">
            {notch}
            <Corner className="-right-[7px] -bottom-px rotate-90 text-card" />
            <Corner className="-top-[7px] -left-px rotate-90 text-card" />
          </div>
        ) : null}
      </div>
      <div className={cx("min-h-24 grow p-4", Boolean(action) && "pr-20")}>
        {title}
        {description ? <p className="mt-1 text-small text-muted-foreground tabular-nums">{description}</p> : null}
      </div>
      {action ? (
        <div className="absolute right-0 bottom-0 z-10 rounded-tl-ctl bg-teal-50 p-2">
          {action}
          <Corner className="-left-[7px] bottom-0 text-teal-50" />
          <Corner className="-top-[7px] right-0 text-teal-50" />
        </div>
      ) : null}
    </Tag>
  )
}
