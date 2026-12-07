"use client"

import { CircleCheck, CircleX, RefreshCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { apiFetch } from "@/lib/api"
import {
  bookingHref,
  holdIsActive,
  type BookingDetail,
  type PaymentStatus,
} from "@/lib/booking"
import { cn } from "@/lib/utils"

export type PaymentEvent = "success" | "failed" | "cancelled"

type Phase = "waiting" | "confirmed" | "failed" | "timeout" | "inactive"

/** The provider may redirect before its webhook lands, so wait for the server to confirm. */
const POLL_INTERVAL_MS = 2500
/** Stop automatically after 90 seconds; the booking page can always be reopened. */
const POLL_BUDGET_MS = 90_000

export function PaymentReturn({
  pnr,
  event,
  status,
  paymentStatus,
  holdExpiresAt,
  serverNow,
  retryHref,
  checkoutHref,
}: {
  pnr: string
  event: PaymentEvent
  status: BookingDetail["status"]
  paymentStatus: PaymentStatus | null
  holdExpiresAt: string | null
  serverNow: number
  retryHref: string | null
  checkoutHref: string
}) {
  const router = useRouter()
  const active = holdIsActive({ status, holdExpiresAt }, serverNow)
  const [phase, setPhase] = useState<Phase>(() =>
    initialPhase(event, status, paymentStatus, active)
  )
  const [retryNonce, setRetryNonce] = useState(0)

  useEffect(() => {
    if (phase !== "waiting") return

    let cancelled = false
    let timer: number | undefined
    // The reader's clock may be wrong; measure against the server clock the page sent.
    const clockOffset = serverNow - Date.now()
    const nowMs = () => Date.now() + clockOffset
    // The API refuses a confirmation that lands after the hold, so a few seconds
    // of grace is all a late webhook gets.
    const holdDeadline = holdExpiresAt
      ? new Date(holdExpiresAt).getTime() + 5_000
      : Number.POSITIVE_INFINITY
    const deadline = Math.min(nowMs() + POLL_BUDGET_MS, holdDeadline)

    async function check() {
      try {
        // The query string stops a browser or proxy from serving a stale copy.
        const { booking } = await apiFetch<{ booking: BookingDetail }>(
          `/bookings/${encodeURIComponent(pnr)}?poll=${Date.now()}`
        )
        if (cancelled) return

        if (booking.status === "CONFIRMED") {
          setPhase("confirmed")
          router.refresh()
          return
        }
        if (booking.status === "EXPIRED") {
          setPhase("failed")
          router.refresh()
          return
        }
        if (booking.status !== "PENDING") {
          setPhase("failed")
          return
        }
        if (booking.payment?.status === "FAILED") {
          setPhase("failed")
          return
        }
      } catch {
        // A dropped poll is not a failed payment. Keep checking until the deadline.
      }

      if (cancelled) return
      if (nowMs() >= deadline) {
        // An expired hold cannot be paid any more; the seats are already back on sale.
        setPhase(nowMs() >= holdDeadline ? "failed" : "timeout")
        return
      }
      timer = window.setTimeout(check, POLL_INTERVAL_MS)
    }

    timer = window.setTimeout(check, 1200)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [phase, pnr, holdExpiresAt, serverNow, retryNonce, router])

  if (phase === "inactive") return null

  if (phase === "waiting") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col gap-3 rounded-xl border border-coach/30 bg-coach/5 p-5 sm:flex-row sm:items-center"
      >
        <Spinner className="size-5 shrink-0 text-coach" />
        <div>
          <p className="font-semibold">Confirming your payment</p>
          <p className="text-sm text-muted-foreground">
            The provider has sent us your payment and we are checking it with
            the server. Keep this page open; it updates by itself.
          </p>
        </div>
      </div>
    )
  }

  if (phase === "confirmed") {
    return (
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-coach/30 bg-coach/5 p-5 sm:flex-row sm:items-center"
      >
        <CircleCheck className="size-5 shrink-0 text-coach" />
        <div>
          <p className="font-semibold">Payment received</p>
          <p className="text-sm text-muted-foreground">
            Your seats are confirmed and the e-ticket below is ready. A copy of
            the booking details goes to your email address on file.
          </p>
        </div>
      </div>
    )
  }

  if (phase === "timeout") {
    return (
      <Notice
        icon={<TriangleAlert className="size-5 text-mustard" />}
        title="Payment is taking longer than usual"
        body="We have not received the provider's confirmation yet. If money left your account, do not pay again — check once more, or open this booking later."
        tone="warning"
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setPhase("waiting")
                setRetryNonce((value) => value + 1)
              }}
            >
              <RefreshCw /> Check again
            </Button>
            <Link
              href={bookingHref(pnr)}
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              Back to booking
            </Link>
          </div>
        }
      />
    )
  }

  const cancelled = event === "cancelled"
  return (
    <Notice
      icon={<CircleX className="size-5 text-signal" />}
      title={cancelled ? "Payment cancelled" : "Payment not completed"}
      body={
        cancelled
          ? "Nothing was charged and your seats are still held for now. You can start the payment again."
          : active
            ? "The provider did not complete the payment. Nothing was charged, and your seats are still held for now."
            : "The payment was not confirmed in time. The seats are back on sale and nothing was charged."
      }
      tone="danger"
      action={
        active ? (
          <Link
            href={checkoutHref}
            className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
          >
            <RefreshCw /> Try payment again
          </Link>
        ) : retryHref ? (
          <Link
            href={retryHref}
            className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
          >
            Choose seats again
          </Link>
        ) : null
      }
    />
  )
}

function initialPhase(
  event: PaymentEvent,
  status: BookingDetail["status"],
  paymentStatus: PaymentStatus | null,
  active: boolean
): Phase {
  if (event !== "success") {
    return status === "PENDING" ? "failed" : "inactive"
  }
  if (status === "CONFIRMED") return "confirmed"
  if (status !== "PENDING") return "inactive"
  if (paymentStatus === "FAILED") return "failed"
  // A hold that already lapsed is not waiting on a webhook any more.
  if (!active) return "failed"
  return "waiting"
}

function Notice({
  icon,
  title,
  body,
  tone,
  action,
}: {
  icon: React.ReactNode
  title: string
  body: string
  tone: "warning" | "danger"
  action?: React.ReactNode
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between",
        tone === "warning"
          ? "border-mustard/50 bg-mustard/12"
          : "border-signal/30 bg-signal/5"
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{body}</p>
        </div>
      </div>
      {action}
    </div>
  )
}
