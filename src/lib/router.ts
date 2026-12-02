/* Tiny hash router: works from any static host and from a single local HTML file. */
import { useMemo, useSyncExternalStore } from "react"

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb)
  return () => window.removeEventListener("hashchange", cb)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return useMemo(() => {
    const [path = "", search = ""] = hash.replace(/^#/, "").split("?")
    const [page = "", id] = path.split("/").filter(Boolean)
    return { page, id, query: new URLSearchParams(search) }
  }, [hash])
}

export const go = (href: string) => { window.location.hash = href.replace(/^#/, "") }

/** Drop the forced ?state= so a "Try again" button leaves the preview state. */
export const clearForcedState = () => {
  const [path, search = ""] = window.location.hash.split("?")
  const q = new URLSearchParams(search)
  q.delete("state")
  window.location.hash = q.size ? `${path}?${q}` : path
}
