/* The one navigation config. The top bar and the mobile bottom bar both read it. */
import { IconBell, IconFuel, IconMap, IconReport, IconSearch, IconUser, type IconType } from "./components/icons"

export type NavItem = { id: string; label: string; mobileLabel: string; href: string; Icon: IconType }

export const NAV = {
  links: [
    { id: "home", label: "Stations", mobileLabel: "Stations", href: "#/home", Icon: IconFuel },
    { id: "map", label: "Map", mobileLabel: "Map", href: "#/map", Icon: IconMap },
    { id: "alerts", label: "Alerts", mobileLabel: "Alerts", href: "#/alerts", Icon: IconBell },
  ] satisfies NavItem[],
  actions: [
    { id: "search", label: "Search", href: "#/home?focus=search", Icon: IconSearch },
    { id: "me", label: "Profile", href: "#/me", Icon: IconUser },
  ],
  report: { label: "Report", Icon: IconReport },
  me: { id: "me", label: "Profile", mobileLabel: "Me", href: "#/me", Icon: IconUser } satisfies NavItem,
}
