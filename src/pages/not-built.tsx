import { StateBlock } from "../components/states"
import { go } from "../lib/router"

/** Shown when the address does not match any page. */
export default function NotBuilt({ name }: { name: string }) {
  return <StateBlock title={`${name} does not exist`} line="The link may be old or mistyped." button="Back to stations" onClick={() => go("#/home")} />
}
