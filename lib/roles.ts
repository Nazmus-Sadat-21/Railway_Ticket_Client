export const ROLES = ["customer", "operator", "admin"] as const

export type Role = (typeof ROLES)[number]

/** Where each role lands after login, and where `/dashboard` sends them. */
export const roleHome: Record<Role, string> = {
  customer: "/dashboard/customer",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
}

/** Names people see in the interface. */
export const roleLabel: Record<Role, string> = {
  customer: "Passenger",
  operator: "Station operator",
  admin: "Administrator",
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value)
}

/**
 * Returns the dashboard home a user should be sent to when they open `pathname`,
 * or `null` when they are allowed to stay.
 * `/dashboard/<role>/...` is only open to that role.
 */
export function redirectForRole(pathname: string, role: Role): string | null {
  const [, first, second] = pathname.split("/")
  if (first !== "dashboard") return null
  if (!second) return roleHome[role]
  if (isRole(second) && second !== role) return roleHome[role]
  return null
}
