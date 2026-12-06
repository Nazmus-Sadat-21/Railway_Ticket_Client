import type { Metadata } from "next"

import { DemoLogins } from "@/components/auth/demo-logins"
import { LoginForm } from "@/components/auth/login-form"
import { getDemoAccounts } from "@/lib/env"
import type { Role } from "@/lib/roles"

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to see your tickets, refunds and travel history.",
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const { next } = await searchParams
  const target = typeof next === "string" ? next : undefined

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-coach uppercase">Welcome back</p>
        <h1 className="font-signage text-3xl font-bold tracking-tight sm:text-4xl">
          Log in to Rail Jatri
        </h1>
        <p id="login-intro" className="text-muted-foreground">
          Pick up where you left off: your seats, your e-tickets and your refunds are waiting.
        </p>
      </header>

      <LoginForm next={target} />

      <DemoLogins roles={Object.keys(getDemoAccounts()) as Role[]} next={target} />
    </div>
  )
}
