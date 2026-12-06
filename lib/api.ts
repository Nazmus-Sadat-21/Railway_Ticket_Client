import type { Role } from "@/lib/roles"

/** The user object the API returns (railway-server User.toPublic()). */
export type ApiUser = {
  id: string
  username: string
  email: string
  phone: string
  image: string | null
  role: Role
  stationId: string | null
  isActive: boolean
  createdAt: string
}

/** An API error with the message to show and, for forms, a message per field. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string>
  ) {
    super(message)
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  json?: unknown
  body?: BodyInit
  signal?: AbortSignal
}

/**
 * Browser-side call to the Express API. Goes through the Next.js /api rewrite,
 * so the session cookie is sent and received on this site's own domain.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = options.json || options.body ? "POST" : "GET", json, body, signal } = options

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      signal,
      headers: json !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: json !== undefined ? JSON.stringify(json) : body,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ApiError(0, "Can't reach Rail Jatri. Check your internet connection and try again.")
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      data?.message ??
      (response.status >= 500
        ? "The booking server isn't responding. Try again in a minute."
        : "That didn't work. Try again.")
    throw new ApiError(response.status, message, data?.errors)
  }
  return data as T
}
