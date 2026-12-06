"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

/**
 * Logs out through the API (POST /api/auth/logout clears the httpOnly cookie),
 * then refreshes so server components re-read the session.
 */
export function useLogout() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function logout() {
    startTransition(async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
      } finally {
        router.push("/")
        router.refresh()
      }
    })
  }

  return { logout, pending }
}
