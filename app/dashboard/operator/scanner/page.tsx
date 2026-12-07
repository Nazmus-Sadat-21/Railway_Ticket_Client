import type { Metadata } from "next"

import { TicketScanner } from "@/components/operator/ticket-scanner"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Ticket scanner" }

export default async function OperatorScannerPage() {
  await requireRole("operator", "/dashboard/operator/scanner")

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
          Station desk
        </p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">
          Ticket scanner
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Check a passenger&apos;s QR ticket on the day of travel. A valid ticket is marked as
          boarded; the same code cannot be used twice.
        </p>
      </header>

      <TicketScanner />
    </div>
  )
}
