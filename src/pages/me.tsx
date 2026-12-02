import { useState } from "react"
import { IconBell, IconLocate, IconPhone, IconSettings, IconShield } from "../components/icons"
import { useOverlays } from "../components/shell"
import { Button, ButtonLink, Segments } from "../components/ui"
import { useSnapshot } from "../lib/api"
import { requestLocation, useLocation } from "../lib/geo"
import { resetMe, setMe, useMe } from "../lib/me"

type Pick = "any" | "petrol" | "diesel"

const Panel = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
  <section className="panel mt-3 p-4 md:p-6">
    <h2 className="name flex items-center gap-2 text-sub">{icon}{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
)

export default function Me() {
  const me = useMe()
  const loc = useLocation()
  const { toast } = useOverlays()
  const { data } = useSnapshot()
  const managed = data?.stations.find((s) => s.id === me.manages)
  const [name, setName] = useState(me.name)
  const where = { off: "Location is off. Fuelwise measures from the city centre.", asking: "Finding you…", on: "Location is on. Distances are from where you are.", denied: "Location is blocked in this browser. Allow it in the browser’s site settings to turn it on." }[loc.status]

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pt-8 pb-8">
      <h1 className="display text-title uppercase">{me.name ? `Hello, ${me.name}` : "You"}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">Your choices live on this device only. There is no account to make.</p>

      <Panel icon={<IconSettings />} title="About you">
        <label className="block text-small text-muted-foreground">Your name
          <input value={name} maxLength={40} autoComplete="given-name" onChange={(e) => setName(e.target.value)} onBlur={() => setMe({ name: name.trim() })} className="field text-foreground" />
        </label>
        <Segments<Pick> name="fuel" label="The fuel you buy" className="mt-5" value={me.fuel ?? "any"}
          options={[{ value: "any", label: "Either" }, { value: "petrol", label: "Petrol" }, { value: "diesel", label: "Diesel" }]}
          onChange={(v) => { setMe({ fuel: v === "any" ? null : v }); toast({ title: v === "any" ? "Showing all stations" : `Showing ${v} stations first`, line: "Your Stations page now starts with this." }) }} />
        <p className="mt-2 text-small text-muted-foreground">Pick a fuel and the Stations page starts with only the stations that sell it.</p>
      </Panel>

      <Panel icon={<IconLocate />} title="Where you are">
        <p className="text-muted-foreground">{where}</p>
        {loc.status !== "on" && loc.status !== "denied" ? <Button className="mt-4 w-full sm:w-auto" onClick={requestLocation}><IconLocate />Allow near stations</Button> : null}
      </Panel>

      <Panel icon={<IconBell />} title="Stations you watch">
        <p className="text-muted-foreground">{me.watching.length ? `You are watching ${me.watching.length} ${me.watching.length === 1 ? "station" : "stations"}.` : "You are not watching any station yet."}</p>
        <ButtonLink variant="line" href="#/alerts" className="mt-4 w-full sm:w-auto"><IconBell />Open alerts</ButtonLink>
      </Panel>

      <Panel icon={<IconPhone />} title="Run a station?">
        <p className="text-muted-foreground">{managed ? `You post for ${managed.name}.` : "Post what you have in stock, so drivers do not queue for nothing."}</p>
        <ButtonLink href="#/manager" className="mt-4 w-full sm:w-auto">Post status</ButtonLink>
      </Panel>

      <Panel icon={<IconShield />} title="Saved on this device">
        <p className="text-muted-foreground">Your name, your fuel and your watched stations. Nothing is sent anywhere.</p>
        <Button variant="line" className="mt-4 w-full sm:w-auto" onClick={() => { resetMe(); setName(""); toast({ title: "Cleared", line: "Your saved choices are gone from this device." }) }}>Clear my saved choices</Button>
      </Panel>
    </div>
  )
}
