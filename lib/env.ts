import type { Role } from "@/lib/roles"

/**
 * One place to read environment variables.
 * Public values (NEXT_PUBLIC_*) are inlined at build time and are safe in the browser.
 * Server values must only be read from server code (Server Components, Route Handlers, proxy.ts).
 */

export const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  apiUrl: process.env.NEXT_PUBLIC_SERVER_API ?? "",
  stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
} as const

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() was called in the browser")
  }
  return {
    jwtSecret: process.env.JWT_SECRET ?? "",
    authCookieName: process.env.AUTH_COOKIE_NAME ?? "rj_session",
  }
}

/**
 * Demo accounts for the one-click buttons on the login page. Server-only: the passwords never
 * reach the browser. A role without both values set gets no button.
 */
export function getDemoAccounts() {
  if (typeof window !== "undefined") {
    throw new Error("getDemoAccounts() was called in the browser")
  }
  const read = (prefix: string) => {
    const identifier = process.env[`DEMO_${prefix}_EMAIL`]?.trim()
    const password = process.env[`DEMO_${prefix}_PASSWORD`]
    return identifier && password ? { identifier, password } : null
  }
  const accounts: Partial<Record<Role, { identifier: string; password: string }>> = {}
  const admin = read("ADMIN")
  const operator = read("OPERATOR")
  const customer = read("CUSTOMER")
  if (admin) accounts.admin = admin
  if (operator) accounts.operator = operator
  if (customer) accounts.customer = customer
  return accounts
}
