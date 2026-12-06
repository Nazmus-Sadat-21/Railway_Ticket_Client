"use client"

import {
  ShieldCheck,
  TicketCheck,
  TrainTrack,
  type LucideIcon,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { demoLogin } from "@/app/(auth)/login/actions"
import { FormAlert } from "@/components/auth/form-alert"
import { safeNext } from "@/components/auth/login-form"
import { Spinner } from "@/components/ui/spinner"
import { ROLES, roleLabel, type Role } from "@/lib/roles"
import { cn } from "@/lib/utils"

const ICONS: Record<Role, LucideIcon> = {
  admin: ShieldCheck,
  operator: TrainTrack,
  customer: TicketCheck,
}

const ORDER: Role[] = ["admin", "operator", "customer"]

/** One-click logins for reviewers. Only roles with credentials in the server's .env appear. */
export function DemoLogins({ roles, next }: { roles: Role[]; next?: string }) {
  const router = useRouter()
  const [pending, setPending] = useState<Role | null>(null)
  const [error, setError] = useState<string | null>(null)

  const available = ORDER.filter(
    (role) => roles.includes(role) && ROLES.includes(role)
  )
  if (!available.length) return null

  async function login(role: Role) {
    setPending(role)
    setError(null)
    try {
      const result = await demoLogin(role)
      if (!result.ok) {
        setError(result.message)
        setPending(null)
        return
      }
      // Only follow `next` for a passenger; staff land on their own dashboard.
      router.replace((role === "customer" && safeNext(next)) || result.home)
      router.refresh()
    } catch {
      setError("The demo login didn't work. Try again.")
      setPending(null)
    }
  }

  return (
    <section aria-labelledby="demo-title" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <h2
          id="demo-title"
          className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          Or try a demo account
        </h2>
        <span className="h-px flex-1 bg-border" />
      </div>

      <FormAlert message={error} />

      <div className="grid gap-2 sm:grid-cols-3">
        {available.map((role) => {
          const Icon = ICONS[role]
          const busy = pending === role
          return (
            <button
              key={role}
              type="button"
              onClick={() => login(role)}
              disabled={pending !== null}
              aria-busy={busy || undefined}
              className={cn(
                "flex h-11 items-center justify-center gap-2 rounded-xl border border-input bg-card px-3 text-sm font-medium transition-colors",
                "hover:border-coach hover:text-coach focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:opacity-60"
              )}
            >
              {busy ? (
                <Spinner className="size-4" />
              ) : (
                <Icon className="size-4" />
              )}
              {roleLabel[role]}
            </button>
          )
        })}
      </div>
    </section>
  )
}
