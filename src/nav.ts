/* The one navigation config. The top bar and the mobile bottom bar both read it. */
export const NAV = {
  links: [
    { id: "home", label: "Stations", mobileLabel: "Home", href: "#/home" },
    { id: "map", label: "Map", mobileLabel: "Map", href: "#/map" },
    { id: "alerts", label: "Alerts", mobileLabel: "Alerts", href: "#/alerts" },
  ],
  actions: [
    { id: "search", label: "Search", href: "#/home?focus=search" },
    { id: "me", label: "Profile", href: "#/me" },
  ],
  report: { label: "Report" },
  me: { id: "me", mobileLabel: "Me", href: "#/me" },
}
