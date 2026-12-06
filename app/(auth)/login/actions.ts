"use server"

import { cookies } from "next/headers"

import { getDemoAccounts, getServerEnv } from "@/lib/env"
import { isRole, roleHome, type Role } from "@/lib/roles"
import { apiOrigin } from "@/lib/server-api"

export type DemoLoginResult =
  { ok: true; home: string } | { ok: false; message: string }

/**
 * Logs in as a demo account. The credentials stay on the server: this function calls the
 * Express login itself, then copies the session cookie it returns onto this site's response.
 */
export async function demoLogin(role: Role): Promise<DemoLoginResult> {
  // Server Functions are public endpoints, so check the argument as well as the type.
  if (!isRole(role)) return { ok: false, message: "Unknown demo account." }
  const account = getDemoAccounts()[role]
  if (!account) {
    return {
      ok: false,
      message: "That demo account isn't set up on this site.",
    }
  }

  let response: Response
  try {
    response = await fetch(`${apiOrigin()}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(account),
      cache: "no-store",
    })
  } catch {
    return {
      ok: false,
      message:
        "Can't reach the Rail Jatri API. Start it with npm run dev in railway-server.",
    }
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    return {
      ok: false,
      message:
        data?.message ?? "The demo login didn't work. Try again in a minute.",
    }
  }

  const { authCookieName } = getServerEnv()
  const session = parseSessionCookie(
    response.headers.getSetCookie(),
    authCookieName
  )
  if (!session) {
    return {
      ok: false,
      message: "The API didn't return a session. Check AUTH_COOKIE_NAME.",
    }
  }

  ;(await cookies()).set(authCookieName, session.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(session.maxAge !== undefined ? { maxAge: session.maxAge } : {}),
  })

  const userRole = data?.user?.role
  return {
    ok: true,
    home: isRole(userRole) ? roleHome[userRole] : "/dashboard",
  }
}

function parseSessionCookie(headers: string[], name: string) {
  const header = headers.find((entry) => entry.startsWith(`${name}=`))
  if (!header) return null
  const [pair, ...attributes] = header.split(";")
  const value = decodeURIComponent(pair.slice(name.length + 1))
  if (!value) return null

  const maxAgeAttr = attributes
    .map((attribute) => attribute.trim())
    .find((attribute) => attribute.toLowerCase().startsWith("max-age="))
  const maxAge = maxAgeAttr ? Number(maxAgeAttr.split("=")[1]) : undefined
  return { value, maxAge: Number.isFinite(maxAge) ? maxAge : undefined }
}
