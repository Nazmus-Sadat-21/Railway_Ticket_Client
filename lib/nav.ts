import {
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MapPinned,
  Route,
  ScanLine,
  Settings2,
  Store,
  TicketCheck,
  TrainFront,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react"

import type { Role } from "@/lib/roles"

export type NavLink = {
  label: string
  href: string
  icon?: LucideIcon
}

/** Links in the public navbar. Anchors point at home sections until their own pages exist. */
export const publicNav: NavLink[] = [
  { label: "Book tickets", href: "/#search" },
  { label: "Departures", href: "/#departures" },
  { label: "Popular routes", href: "/#routes" },
  { label: "Coach classes", href: "/#classes" },
  { label: "Help", href: "/#help" },
]

/** Shortcuts in the account menu, per role. */
export const accountMenu: Record<Role, NavLink[]> = {
  customer: [
    { label: "My dashboard", href: "/dashboard/customer", icon: LayoutDashboard },
    { label: "My bookings", href: "/dashboard/customer/bookings", icon: TicketCheck },
    { label: "Profile", href: "/dashboard/customer/profile", icon: UserRound },
  ],
  operator: [
    { label: "Station desk", href: "/dashboard/operator", icon: LayoutDashboard },
    { label: "Scan tickets", href: "/dashboard/operator/scanner", icon: ScanLine },
    { label: "Counter sales", href: "/dashboard/operator/counter-sales", icon: Store },
  ],
  admin: [
    { label: "Admin console", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Reports", href: "/dashboard/admin/reports", icon: BarChart3 },
    { label: "Profile", href: "/dashboard/admin/profile", icon: UserRound },
  ],
}

/** Dashboard sidebar per role. Used from Module 3. */
export const dashboardNav: Record<Role, NavLink[]> = {
  customer: [
    { label: "Overview", href: "/dashboard/customer", icon: LayoutDashboard },
    { label: "My bookings", href: "/dashboard/customer/bookings", icon: TicketCheck },
    { label: "Profile", href: "/dashboard/customer/profile", icon: UserRound },
  ],
  operator: [
    { label: "Overview", href: "/dashboard/operator", icon: LayoutDashboard },
    { label: "Trips", href: "/dashboard/operator/trips", icon: CalendarClock },
    { label: "Ticket scanner", href: "/dashboard/operator/scanner", icon: ScanLine },
    { label: "Counter sales", href: "/dashboard/operator/counter-sales", icon: Store },
    { label: "Profile", href: "/dashboard/operator/profile", icon: UserRound },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Stations", href: "/dashboard/admin/stations", icon: Building2 },
    { label: "Trains", href: "/dashboard/admin/trains", icon: TrainFront },
    { label: "Routes", href: "/dashboard/admin/routes", icon: Route },
    { label: "Trips", href: "/dashboard/admin/trips", icon: MapPinned },
    { label: "Fares and rules", href: "/dashboard/admin/fares", icon: Settings2 },
    { label: "Bookings", href: "/dashboard/admin/bookings", icon: ClipboardList },
    { label: "Payments", href: "/dashboard/admin/payments", icon: CreditCard },
    { label: "Reports", href: "/dashboard/admin/reports", icon: BarChart3 },
    { label: "Profile", href: "/dashboard/admin/profile", icon: UserRound },
  ],
}

export const footerNav: { title: string; links: NavLink[] }[] = [
  {
    title: "Travel",
    links: [
      { label: "Book tickets", href: "/#search" },
      { label: "Today's departures", href: "/#departures" },
      { label: "Popular routes", href: "/#routes" },
      { label: "Coach classes and fares", href: "/#classes" },
    ],
  },
  {
    title: "Your trip",
    links: [
      { label: "My bookings", href: "/dashboard/customer/bookings" },
      { label: "How booking works", href: "/#how-it-works" },
      { label: "Questions and refunds", href: "/#help" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Create an account", href: "/register" },
      { label: "Photo credits", href: "/credits" },
    ],
  },
]
