import { cookies } from "next/headers"

import { getServerEnv, publicEnv } from "@/lib/env"

/**
 * The API origin, e.g. http://localhost:5001. A trailing /api is tolerated.
 * Server Components can't use the Next.js rewrite reliably, so they call Express directly
 * and forward the session cookie themselves.
 */
export function apiOrigin() {
  const raw = publicEnv.apiUrl || "http://localhost:5001"
  return raw.replace(/\/+$/, "").replace(/\/api$/, "")
}

export class ServerApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

/**
 * GET a JSON resource from the Express API as the logged-in user.
 * Use only in Server Components and Server Functions; never import this in the browser.
 */
export async function serverApiFetch<T>(path: string): Promise<T> {
  const { authCookieName } = getServerEnv()
  const token = (await cookies()).get(authCookieName)?.value

  let response: Response
  try {
    response = await fetch(`${apiOrigin()}/api${path}`, {
      headers: token ? { cookie: `${authCookieName}=${token}` } : undefined,
      cache: "no-store",
    })
  } catch {
    throw new ServerApiError(
      0,
      "Can't reach the Rail Jatri API. Start it with npm run dev in railway-server."
    )
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ServerApiError(
      response.status,
      data?.message ?? "The booking server could not answer just now. Try again in a minute."
    )
  }
  return data as T
}
