/* Type litres or kwacha and the other follows. The price comes from the API. */
import { useState } from "react"
import { FUELS } from "../../shared/contract.ts"
import { FUEL_LABEL, type FuelType } from "../lib/status"
import { Button, Segments } from "./ui"

const clean = (v: string) => v.replace(/[^\d.]/g, "").slice(0, 7)
const round = (n: number, d: number) => (n ? String(Math.round(n * 10 ** d) / 10 ** d) : "")

export function FuelBudget({ prices, onFind }: { prices: Record<FuelType, number>; onFind: (fuel: FuelType) => void }) {
  const [fuel, setFuel] = useState<FuelType>("petrol")
  const [typed, setTyped] = useState<{ in: "litres" | "mk"; value: string }>({ in: "litres", value: "20" })
  const price = prices[fuel]
  const n = Number(typed.value) || 0
  const litres = typed.in === "litres" ? typed.value : round(n / price, 1)
  const money = typed.in === "mk" ? typed.value : round(n * price, 0)
  const input = "field num h-auto py-1 text-[32px] leading-none"

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (Number(litres) > 0) onFind(fuel) }}>
      <Segments name="budget-fuel" label="Fuel type" value={fuel} onChange={setFuel} options={FUELS.map((f) => ({ value: f, label: FUEL_LABEL[f] }))} />
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <label className="block text-muted-foreground">Litres
          <input inputMode="decimal" value={litres} onChange={(e) => setTyped({ in: "litres", value: clean(e.target.value) })} className={`${input} text-foreground`} />
        </label>
        <label className="block text-muted-foreground">Kwacha (MK)
          <input inputMode="decimal" value={money} onChange={(e) => setTyped({ in: "mk", value: clean(e.target.value) })} className={`${input} text-foreground`} />
        </label>
      </div>
      <p className="mt-3 text-small text-muted-foreground">MK {price.toLocaleString("en-GB")} per litre. Demo price from the mock API.</p>
      <Button type="submit" className="mt-6 w-full sm:w-auto" disabled={!(Number(litres) > 0)}>Find {FUEL_LABEL[fuel].toLowerCase()} stations</Button>
    </form>
  )
}
