import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { getServerEnv } from "@/lib/env"
import { verifySessionToken, type Session } from "@/lib/jwt"
import { roleHome, type Role } from "@/lib/roles"

/**
 * Reads and verifies the auth cookie on the server.
 * Returns null for guests. Use only in Server Components, Server Functions and Route Handlers.
 */
export async function getSession(): Promise<Session | null> {
  const { jwtSecret, authCookieName } = getServerEnv()
  const token = (await cookies()).get(authCookieName)?.value
  if (!token) return null
  return verifySessionToken(token, jwtSecret)
}

/**
 * For role dashboards: returns the session, or redirects guests to /login
 * and other roles to their own dashboard. proxy.ts does the same earlier; this is a second check.
 */
export async function requireRole(role: Role, from: string): Promise<Session> {
  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(from)}`)
  if (session.role !== role) redirect(roleHome[session.role])
  return session
}

export type { Session }
