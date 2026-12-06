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
