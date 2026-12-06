import { isRole, type Role } from "@/lib/roles"

/**
 * The session the Express API signs into the auth cookie (HS256).
 * See docs/PROJECT_PLAN.md, "JWT payload contract".
 */
export type Session = {
  userId: string
  role: Role
  username: string
  image?: string
  stationId?: string
  expiresAt: number
}

const encoder = new TextEncoder()

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/")
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function decodeJson(part: string): Record<string, unknown> | null {
  try {
    return JSON.parse(new TextDecoder().decode(base64UrlToBytes(part)))
  } catch {
    return null
  }
}

/**
 * Verifies an HS256 JWT with Web Crypto (works in proxy.ts and Server Components,
 * no extra dependency). Returns null for anything invalid, expired or malformed.
 */
export async function verifySessionToken(
  token: string,
  secret: string
): Promise<Session | null> {
  if (!token || !secret) return null

  const parts = token.split(".")
  if (parts.length !== 3) return null
  const [headerPart, payloadPart, signaturePart] = parts

  const header = decodeJson(headerPart)
  if (!header || header.alg !== "HS256") return null

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    )
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToBytes(signaturePart),
      encoder.encode(`${headerPart}.${payloadPart}`)
    )
    if (!valid) return null
  } catch {
    return null
  }

  const payload = decodeJson(payloadPart)
  if (!payload) return null

  const exp = typeof payload.exp === "number" ? payload.exp : 0
  if (exp * 1000 <= Date.now()) return null

  const userId = payload.sub ?? payload.userId
  if (typeof userId !== "string" || !isRole(payload.role)) return null

  return {
    userId,
    role: payload.role,
    username: typeof payload.username === "string" ? payload.username : "Traveller",
    image: typeof payload.image === "string" ? payload.image : undefined,
    stationId: typeof payload.stationId === "string" ? payload.stationId : undefined,
    expiresAt: exp * 1000,
  }
}
