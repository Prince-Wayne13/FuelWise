/* What a driver chooses on this device: a name, a fuel, and the stations they watch.
   Kept in this browser only. There is no sign-in in this version. */
import { useSyncExternalStore } from "react"
import type { FuelType } from "../../shared/contract.ts"

export type Me = { name: string; fuel: FuelType | null; watching: string[]; manages: string | null }
const KEY = "fuelwise:me"
const EMPTY: Me = { name: "", fuel: null, watching: [], manages: null }

function read(): Me {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v && typeof v === "object") {
      return {
        name: typeof v.name === "string" ? v.name.slice(0, 40) : "",
        fuel: v.fuel === "petrol" || v.fuel === "diesel" ? v.fuel : null,
        watching: Array.isArray(v.watching) ? v.watching.filter((x: unknown) => typeof x === "string").slice(0, 50) : [],
        manages: typeof v.manages === "string" ? v.manages : null,
      }
    }
  } catch { /* storage can be unavailable or hold something unexpected */ }
  return EMPTY
}

let me: Me = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)) } catch { /* ignore */ } }

export const setMe = (next: Partial<Me>) => { me = { ...me, ...next }; save(); emit() }
export const resetMe = () => { me = EMPTY; try { localStorage.removeItem(KEY) } catch { /* ignore */ } emit() }
export const toggleWatch = (id: string) =>
  setMe({ watching: me.watching.includes(id) ? me.watching.filter((x) => x !== id) : [...me.watching, id] })

export const useMe = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => me)
