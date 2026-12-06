import { NextResponse, type NextRequest } from "next/server"

import { getServerEnv } from "@/lib/env"
import { verifySessionToken } from "@/lib/jwt"
import { redirectForRole, roleHome } from "@/lib/roles"

/**
 * Role-based route guard (Next.js 16 "proxy", formerly middleware).
 * This is for user experience only: the Express API checks role and ownership on every request.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const { jwtSecret, authCookieName } = getServerEnv()
  const token = request.cookies.get(authCookieName)?.value
  const session = token ? await verifySessionToken(token, jwtSecret) : null

  const isAuthPage = pathname === "/login" || pathname === "/register"

  if (isAuthPage) {
    return session
      ? NextResponse.redirect(new URL(roleHome[session.role], request.url))
      : NextResponse.next()
  }

  // Everything else in the matcher is under /dashboard.
  if (!session) {
    const login = new URL("/login", request.url)
    login.searchParams.set("next", pathname + search)
    return NextResponse.redirect(login)
  }

  const target = redirectForRole(pathname, session.role)
  if (target) return NextResponse.redirect(new URL(target, request.url))

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
}
