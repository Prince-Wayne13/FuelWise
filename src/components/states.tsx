/* Loading, empty, error and no-permission. A sentence and one button; no pictures. */
import { Button } from "./ui"
import { Ring } from "./loader"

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

export function LoadingScreen() {
  return (
    <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-linear-to-b from-teal-50 to-card px-6 text-center">
      <Ring size={72} className="text-teal-700" />
      <h1 className="display mt-10 text-heading">Reading queues around Blantyre</h1>
      <p className="mt-2 text-small text-muted-foreground">Combining station posts and live phone signals</p>
    </div>
  )
}
