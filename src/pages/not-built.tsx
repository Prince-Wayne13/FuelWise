import { StateBlock } from "../components/states"
import { go } from "../lib/router"

export default function NotBuilt({ name }: { name: string }) {
  return <StateBlock title={`${name} comes next`} line="This screen is not part of this batch." button="Back to stations" onClick={() => go("#/home")} />
}
