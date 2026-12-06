import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { TrainsManager } from "@/components/dashboard/admin/trains-manager"
import type { AdminTrain } from "@/lib/network"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Trains" }

export default async function AdminTrainsPage() {
  await requireRole("admin", "/dashboard/admin/trains")

  let trains: AdminTrain[]
  try {
    const data = await serverApiFetch<{ trains: AdminTrain[] }>("/admin/trains")
    trains = data.trains
  } catch (error) {
    return (
      <ApiErrorCard
        title="Trains could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">Network</p>
        <h1 className="font-signage text-2xl font-bold tracking-tight sm:text-3xl">Trains</h1>
        <p className="max-w-2xl text-muted-foreground">
          Each train carries its own coaches, classes and seat layout. The layout becomes the seat
          map passengers pick from.
        </p>
      </header>

      <TrainsManager trains={trains} />
    </div>
  )
}
