/* What sits on the map. The same parts are used by Google Maps and the preview map. */
import { cx } from "../lib/cx"
import { queueLine } from "../lib/estimate"
import type { Placed } from "../lib/geo"
import { STATUS } from "../lib/status"
import { Mark } from "../components/ui"

export const shortName = (n: string) => n.replace(/ Station$/, "")

export function Pin({ station: s, selected }: { station: Placed; selected: boolean }) {
  const v = STATUS[s.status]
  return (
    <div className="flex cursor-pointer flex-col items-center font-sans text-foreground">
      <div className={cx("flex h-9 items-stretch overflow-hidden rounded-ctl border border-foreground shadow-float", selected ? "h-auto bg-teal-900 text-card" : "bg-card")}>
        <span className={cx("flex w-8 items-center justify-center", v.block)}><Mark status={s.status} size={15} /></span>
        <span className="flex flex-col justify-center px-2 py-1 text-left leading-tight whitespace-nowrap">
          {selected ? <span className="name text-[14px]">{shortName(s.name)}</span> : null}
          <span className="strong text-[12px]">{v.label}{selected ? `, ${queueLine(s.queue.cars, s.queue.phones)}` : ""}</span>
        </span>
      </div>
      <span aria-hidden="true" className="size-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-foreground" />
    </div>
  )
}

export const UserDot = () => <div aria-hidden="true" className="size-4 border-[3px] border-card bg-foreground shadow-float" />
export const SearchPin = ({ name }: { name: string }) => (
  <div className="flex flex-col items-center font-sans">
    <span className="strong bg-foreground px-2 py-1 text-[12px] whitespace-nowrap text-card">{name}</span>
    <span aria-hidden="true" className="h-3 w-px bg-foreground" />
  </div>
)
