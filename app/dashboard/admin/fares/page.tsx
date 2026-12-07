import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { RulesManager } from "@/components/dashboard/admin/rules-manager"
import type { AdminBookingRules, AdminRulesResponse } from "@/lib/admin"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Fares and rules" }

export default async function AdminFaresPage() {
  await requireRole("admin", "/dashboard/admin/fares")

  let rules: AdminBookingRules
  try {
    const data = await serverApiFetch<AdminRulesResponse>("/admin/rules")
    rules = data.rules
  } catch (error) {
    return (
      <ApiErrorCard
        title="Fares and rules could not load"
        message={
          error instanceof Error ? error.message : "Try again in a minute."
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Pricing
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Fares and rules
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Every class is priced from a base fare plus a per-kilometre rate.
          These rules also set how long seats are held, how far ahead tickets
          open and what a cancellation refunds.
        </p>
      </header>

      <RulesManager initial={rules} />
    </div>
  )
}
