"use client"

import { Undo2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ApiError, apiFetch } from "@/lib/api"

/** Gives held seats back before payment. The server cancels the PENDING booking and frees them. */
export function ReleaseHoldButton({
  bookingId,
  seatCount,
}: {
  bookingId: string
  seatCount: number
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function release() {
    setPending(true)
    setError(null)
    try {
      await apiFetch(`/bookings/${bookingId}/cancel`, {
        json: { reason: "Released by the passenger before payment." },
      })
      setOpen(false)
      router.refresh()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "That didn't work. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  const seats = seatCount === 1 ? "this seat" : `these ${seatCount} seats`

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <AlertDialogTrigger
        render={<Button variant="outline" className="h-11" />}
      >
        <Undo2 /> Release seats
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-signal/10 text-signal">
            <Undo2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Release {seats}?</AlertDialogTitle>
          <AlertDialogDescription>
            You haven&apos;t paid, so nothing is charged. Other passengers can
            book {seats} straight away.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            Keep my seats
          </AlertDialogCancel>
          <Button variant="destructive" onClick={release} disabled={pending}>
            {pending ? "Releasing…" : "Release seats"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
