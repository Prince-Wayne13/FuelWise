/* For trying the preview: paste a key here. It stays in this browser. */
import { useState } from "react"
import { Modal } from "../components/dialogs"
import { Button } from "../components/ui"
import { clearConfig, saveConfig, type MapsConfig } from "./loader"

export function Connect({ open, onClose, config }: { open: boolean; onClose: () => void; config: MapsConfig | null }) {
  const [key, setKey] = useState("")
  const [mapId, setMapId] = useState("")
  const [error, setError] = useState("")
  return (
    <Modal open={open} onClose={onClose} label="Connect Google Maps">
      <h2 className="display text-heading">Connect Google Maps</h2>
      <p className="mt-2 text-small text-muted-foreground">Your key is saved in this browser only. Turn on Maps JavaScript API, Places API (New) and Routes API. Restrict the key to your website and those APIs, and set a budget alert.</p>
      <form className="mt-4" onSubmit={(e) => {
        e.preventDefault()
        if (!/^[\w-]{20,}$/.test(key.trim())) return setError("That does not look like a Google API key.")
        try { saveConfig(key.trim(), mapId.trim()) } catch { return setError("This browser will not save the key.") }
        window.location.reload()
      }}>
        <label className="block text-small text-muted-foreground">API key
          <input type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => { setKey(e.target.value); setError("") }} className="field text-foreground" />
        </label>
        <label className="mt-4 block text-small text-muted-foreground">Map ID (optional, for the Fuelwise map style)
          <input autoComplete="off" spellCheck={false} value={mapId} onChange={(e) => setMapId(e.target.value)} className="field text-foreground" />
        </label>
        {error ? <p role="alert" className="mt-3 text-small text-out-text">{error}</p> : null}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button variant="line" onClick={onClose}>Cancel</Button>
          <Button type="submit">Connect</Button>
        </div>
      </form>
      {config?.from === "device" ? (
        <button type="button" className="press strong mt-4 min-h-11 text-small underline underline-offset-4" onClick={() => { clearConfig(); window.location.reload() }}>Remove the saved key</button>
      ) : null}
    </Modal>
  )
}
