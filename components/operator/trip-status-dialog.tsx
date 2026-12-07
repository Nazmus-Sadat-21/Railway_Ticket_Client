"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { ApiError, apiFetch } from "@/lib/api"
import type { TripStatus } from "@/lib/dashboard"
import { tripStatusLabel } from "@/lib/network"
import { operatorStatusOptions } from "@/lib/operator"
import { formatDateLong } from "@/lib/time"

/** Change a trip's status from the station desk. Cancelling stays an admin action. */
export function TripStatusDialog({
  tripId,
  date,
  status,
  delayMinutes,
  trainLabel,
  open,
  onOpenChange,
}: {
  tripId: string
  date: string
  status: TripStatus
  delayMinutes: number
  trainLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const options = operatorStatusOptions(status)
  const cancelled = status === "CANCELLED"
  const [nextStatus, setNextStatus] = useState<TripStatus>(status)
  const [delay, setDelay] = useState(String(delayMinutes || 15))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setNextStatus(status)
    setDelay(String(delayMinutes || 15))
    setError(null)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await apiFetch(`/operator/trips/${tripId}/status`, {
        method: "PATCH",
        json: {
          status: nextStatus,
          delayMinutes: nextStatus === "DELAYED" ? Number(delay) || 15 : 0,
        },
      })
      onOpenChange(false)
      router.refresh()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That didn't work. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update trip status</DialogTitle>
          <DialogDescription>
            {trainLabel} on {formatDateLong(date)}
          </DialogDescription>
        </DialogHeader>

        {cancelled ? (
          <p className="rounded-lg border border-signal/25 bg-signal/5 px-3 py-2 text-sm text-signal">
            This trip was cancelled by an administrator and cannot be reopened here.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField
                id="operator-trip-status"
                label="Status"
                hint={
                  nextStatus === "DELAYED"
                    ? "Confirmed passengers are emailed about a delay."
                    : undefined
                }
              >
                <NativeSelect
                  id="operator-trip-status"
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value as TripStatus)}
                  className="w-full [&>select]:h-10"
                >
                  {options.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {tripStatusLabel[value]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </AdminField>
              <AdminField
                id="operator-trip-delay"
                label="Delay (minutes)"
                hint="Used when the status is Delayed."
              >
                <Input
                  id="operator-trip-delay"
                  type="number"
                  min={0}
                  max={1440}
                  value={delay}
                  onChange={(event) => setDelay(event.target.value)}
                  className="h-10"
                  disabled={nextStatus !== "DELAYED"}
                />
              </AdminField>
            </div>

            {options.length === 1 ? (
              <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                This trip is closed. There are no further status changes.
              </p>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
                {error}
              </p>
            ) : null}

            <DialogFooter>
              <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
              <Button type="submit" disabled={pending || options.length === 1}>
                {pending ? "Saving…" : "Save status"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
