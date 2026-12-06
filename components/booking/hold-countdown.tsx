"use client"

import { Timer, TimerOff } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

/**
 * Counts down a seat hold. `serverNow` corrects for a wrong clock on the passenger's device,
 * so the timer matches the server, which is what actually releases the seats.
 */
export function HoldCountdown({
  startedAt,
  expiresAt,
  serverNow,
  retryHref,
}: {
  startedAt: string
  expiresAt: string
  serverNow: number
  retryHref: string | null
}) {
  const router = useRouter()
  const refreshed = useRef(false)
  const offset = useRef<number | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)

  const end = new Date(expiresAt).getTime()
  const total = Math.max(1, end - new Date(startedAt).getTime())

  useEffect(() => {
    if (offset.current === null) offset.current = serverNow - Date.now()
    const tick = () => setRemaining(end - (Date.now() + (offset.current ?? 0)))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [end, serverNow])

  const expired = remaining !== null && remaining <= 0

  useEffect(() => {
    // Reload once so the page shows the expired booking; never loop if clocks disagree.
    if (expired && !refreshed.current) {
      refreshed.current = true
      router.refresh()
    }
  }, [expired, router])

  if (expired) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <TimerOff className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-semibold">Your hold has run out</p>
            <p className="text-sm text-muted-foreground">
              The seats are back on sale. If they are still free, you can pick
              them again.
            </p>
          </div>
        </div>
        {retryHref ? (
          <Link href={retryHref} className={cn(buttonVariants(), "shrink-0")}>
            Choose seats again
          </Link>
        ) : null}
      </div>
    )
  }

  const percent =
    remaining === null
      ? 100
      : Math.min(100, Math.max(0, (remaining / total) * 100))
  const urgent = remaining !== null && remaining < 2 * 60 * 1000
  const minutesLeft = remaining === null ? null : Math.ceil(remaining / 60000)

  return (
    <div
      className={cn(
        "rounded-xl border p-5",
        urgent
          ? "border-signal/35 bg-signal/5"
          : "border-mustard/50 bg-mustard/12"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Timer
            className={cn(
              "mt-0.5 size-5 shrink-0",
              urgent ? "text-signal" : "text-ink dark:text-mustard"
            )}
          />
          <div>
            <p className="font-semibold">Your seats are held</p>
            <p className="text-sm text-muted-foreground">
              Pay before the timer ends, or the seats go back on sale.
            </p>
          </div>
        </div>
        <p
          className={cn(
            "font-signage text-4xl leading-none font-bold tabular-nums",
            urgent && "text-signal"
          )}
          aria-hidden
        >
          {remaining === null ? "--:--" : formatRemaining(remaining)}
        </p>
        <p className="sr-only" aria-live="polite">
          {minutesLeft === null
            ? ""
            : `About ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} left to pay.`}
        </p>
      </div>
      <div
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-foreground/10"
        role="progressbar"
        aria-label="Time left on the seat hold"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-1000 ease-linear",
            urgent ? "bg-signal" : "bg-coach"
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
