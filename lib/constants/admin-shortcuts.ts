export interface CommandHubShortcut {
  id: string
  title: string
  category: string
  href: string
  icon: "Sparkles" | "Share2" | "Inbox" | "Boxes" | "Settings"
  description: string
  badge?: string
}

export const ADMIN_HUB_SHORTCUTS: CommandHubShortcut[] = [
  {
    id: "hub-studio",
    title: "Packages, Tickets & Sync",
    category: "Operational Hubs",
    href: "/admin/studio",
    icon: "Sparkles",
    description:
      "5-tier Umrah packages, group tickets & B2B vendor sync inbox",
    badge: "Studio",
  },
  {
    id: "hub-campaigns",
    title: "Social Campaigns",
    category: "Operational Hubs",
    href: "/admin/campaigns",
    icon: "Share2",
    description: "Core 5 social media scheduler, media uploads & live analytics",
    badge: "Campaigns",
  },
  {
    id: "hub-desk",
    title: "Bookings & Pilgrim Desk",
    category: "Operational Hubs",
    href: "/admin/desk",
    icon: "Inbox",
    description:
      "Kanban booking pipeline, direct pricing ledger & wa.me concierge links",
    badge: "Desk",
  },
  {
    id: "hub-catalog",
    title: "Catalog & Dynamic Inventory",
    category: "Operations & Inventory",
    href: "/admin/catalog",
    icon: "Boxes",
    description:
      "Hotels, visa tariffs, transport sectors, ziyarat, flights & suppliers",
    badge: "Catalog",
  },
  {
    id: "hub-settings",
    title: "Connections & Settings",
    category: "System",
    href: "/admin/settings",
    icon: "Settings",
    description: "Social accounts, agency branding, staff access & health",
    badge: "Settings",
  },
]
