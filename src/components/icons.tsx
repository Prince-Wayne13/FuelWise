/* Every icon in the app comes from this one set (Lucide), the same family the T-Tech nav uses.
   Thin outline, rounded ends. Change the look here and it changes everywhere. */
import type { LucideProps } from "lucide-react"
import {
  ArrowUpRight, Bell, BellRing, Car, Check, ChevronDown, ChevronRight, CircleCheck, CircleHelp, CircleX, Clock, Droplets,
  Fuel, House, LocateFixed, MapPin, Map as MapIcon, MessageSquarePlus, Minus, Navigation, Plus, Search, Settings,
  ShieldCheck, SlidersHorizontal, Smartphone, TriangleAlert, User, Wifi, WifiOff, X,
} from "lucide-react"
import type { ComponentType } from "react"

export type IconType = ComponentType<LucideProps>

/** Default look: the size and line weight of the T-Tech nav icons. */
const base = (Icon: IconType): IconType => (props) => <Icon size={18} strokeWidth={1.75} aria-hidden="true" {...props} />

export const IconHome = base(House)
export const IconMap = base(MapIcon)
export const IconBell = base(Bell)
export const IconBellRing = base(BellRing)
export const IconUser = base(User)
export const IconSearch = base(Search)
export const IconFuel = base(Fuel)
export const IconPlus = base(Plus)
export const IconMinus = base(Minus)
export const IconLeaves = base(ArrowUpRight)
export const IconDirections = base(Navigation)
export const IconCheck = base(Check)
export const IconClose = base(X)
export const IconChevronDown = base(ChevronDown)
export const IconChevronRight = base(ChevronRight)
export const IconCar = base(Car)
export const IconClock = base(Clock)
export const IconDroplets = base(Droplets)
export const IconLocate = base(LocateFixed)
export const IconPin = base(MapPin)
export const IconReport = base(MessageSquarePlus)
export const IconSettings = base(Settings)
export const IconShield = base(ShieldCheck)
export const IconSliders = base(SlidersHorizontal)
export const IconPhone = base(Smartphone)
export const IconOnline = base(Wifi)
export const IconOffline = base(WifiOff)

/* Status icons differ by shape as well as colour, so they read without colour. */
export const IconHas = base(CircleCheck)
export const IconLow = base(TriangleAlert)
export const IconOut = base(CircleX)
export const IconUnknown = base(CircleHelp)
