/* Loading, empty, error and no-permission. A sentence and one button; no pictures. */
import { cx } from "../lib/cx"
import { Button } from "./ui"

export function StateBlock({ title, line, button, onClick }: { title: string; line: string; button: string; onClick: () => void }) {
  return (
    <div role="status" className="rise flex grow flex-col justify-center px-4 py-16">
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="display max-w-2xl text-title">{title}</h1>
        <p className="mt-4 max-w-md text-muted-foreground">{line}</p>
        <Button className="mt-8 w-full sm:w-auto" onClick={onClick}>{button}</Button>
      </div>
    </div>
  )
}

export const Skeleton = ({ className }: { className: string }) => <div aria-hidden="true" className={cx("skeleton", className)} />

export function LoadingScreen() {
  return (
    <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-linear-to-b from-teal-50 to-card px-6 text-center">
      <div className="relative flex size-48 items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 192 192" className="absolute inset-0 size-full" fill="none">
          <circle cx="96" cy="96" r="95" stroke="var(--teal-100)" strokeWidth="1.5" />
          <circle cx="96" cy="96" r="76" stroke="var(--teal-100)" strokeWidth="5" />
        </svg>
        <svg viewBox="0 0 192 192" className="spin absolute inset-0 size-full" fill="none">
          <path d="M96 172a76 76 0 0 1-66-38" stroke="var(--teal-700)" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <span className="flex size-20 items-center justify-center rounded-full bg-teal-700 text-card">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" /></svg>
        </span>
      </div>
      <h1 className="display mt-10 text-heading">Reading queues around Blantyre</h1>
      <p className="mt-2 text-small text-muted-foreground">Combining station posts and live phone signals</p>
    </div>
  )
}
