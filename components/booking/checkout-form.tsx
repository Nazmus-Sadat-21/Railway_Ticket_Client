"use client"

import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  LockKeyhole,
  ShieldCheck,
  Ticket,
  TrainFront,
  X,
  CheckCircle2,
  Phone,
  KeyRound,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { FormAlert } from "@/components/auth/form-alert"
import { HoldCountdown } from "@/components/booking/hold-countdown"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, apiFetch } from "@/lib/api"
import {
  bookingHref,
  checkoutHref,
  type BookingDetail,
  type StartPaymentResponse,
} from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"
import { formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

type WalletMethod = "bkash" | "nagad"

const METHODS: {
  id: WalletMethod
  name: string
  label: string
  tint: string
  bg: string
  border: string
  logoBg: string
  numberLabel: string
  numberPlaceholder: string
  pinLabel: string
  accent: string
}[] = [
  {
    id: "bkash",
    name: "bKash",
    label: "bKash",
    tint: "text-[#E2136E]",
    bg: "bg-[#E2136E]",
    border: "border-[#E2136E]",
    logoBg: "bg-[#FDE7F0]",
    numberLabel: "bKash Account Number",
    numberPlaceholder: "e.g. 01XXXXXXXXX",
    pinLabel: "bKash PIN",
    accent: "#E2136E",
  },
  {
    id: "nagad",
    name: "Nagad",
    label: "Nagad",
    tint: "text-[#F15A29]",
    bg: "bg-[#F15A29]",
    border: "border-[#F15A29]",
    logoBg: "bg-[#FDEBE6]",
    numberLabel: "Nagad Account Number",
    numberPlaceholder: "e.g. 01XXXXXXXXX",
    pinLabel: "Nagad PIN",
    accent: "#F15A29",
  },
]

function methodMeta(id: WalletMethod) {
  return METHODS.find((m) => m.id === id) ?? METHODS[0]
}

function extractToken(checkoutUrl: string) {
  try {
    const u = new URL(checkoutUrl)
    return { token: u.searchParams.get("token") ?? "", tx: u.searchParams.get("tx") ?? "" }
  } catch {
    return { token: "", tx: "" }
  }
}

type Phase = "idle" | "starting" | "input" | "confirming" | "success"

/**
 * Checkout: pick bKash/Nagad, enter a demo number + PIN, confirm on the server.
 * The server-side confirmation (signed session) is the source of truth; this UI
 * never marks a booking paid on its own (BR-05).
 */
export function CheckoutForm({
  booking,
  serverNow,
  retryHref,
}: {
  booking: BookingDetail
  serverNow: number
  retryHref: string | null
}) {
  const router = useRouter()
  const [method, setMethod] = useState<WalletMethod>("bkash")
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [walletNumber, setWalletNumber] = useState("")
  const [pin, setPin] = useState("")
  const [session, setSession] = useState<{ token: string; tx: string; provider: WalletMethod } | null>(null)

  const fromStation = booking.route?.stops[0]?.station ?? null
  const toStation = booking.route?.stops[1]?.station ?? null
  const fareTotal = booking.farePerSeat * booking.seats.length
  const seatClass = booking.seats[0]?.class
  const m = methodMeta(method)

  async function startPayment() {
    if (phase === "starting" || phase === "confirming") return
    setPhase("starting")
    setError(null)
    setFieldErrors({})
    try {
      const response = await apiFetch<StartPaymentResponse>(`/bookings/${booking.id}/pay`, {
        method: "POST",
        json: { provider: method },
      })
      // For wallet demo providers we show the in-app payment UI.
      if (response.provider === "bkash" || response.provider === "nagad") {
        const { token, tx } = extractToken(response.checkoutUrl)
        setSession({ token, tx: tx || response.transactionId, provider: response.provider as WalletMethod })
        setPhase("input")
        return
      }
      // Fallback: real gateway redirect.
      window.location.assign(response.checkoutUrl)
    } catch (caught) {
      setPhase("idle")
      if (caught instanceof ApiError && caught.status === 401) {
        router.push(`/login?next=${encodeURIComponent(checkoutHref(booking.pnr))}`)
        return
      }
      if (caught instanceof ApiError && caught.status === 409) {
        setError(caught.message)
        router.refresh()
        return
      }
      setError(caught instanceof ApiError ? caught.message : "The payment could not start. Try again.")
    }
  }

  async function confirmPayment() {
    if (!session || phase === "confirming") return
    setError(null)
    setFieldErrors({})

    const normalized = walletNumber.replace(/[\s-]/g, "")
    const localErrors: Record<string, string> = {}
    if (!/^01[3-9]\d{8}$/.test(normalized)) {
      localErrors.walletNumber = "Enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX)."
    }
    if (!/^\d{4}$/.test(pin)) {
      localErrors.pin = "Enter a 4-digit PIN."
    }
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors)
      return
    }

    setPhase("confirming")
    try {
      await apiFetch(`/payments/wallet/${session.provider}/${booking.id}/confirm`, {
        method: "POST",
        json: { token: session.token, walletNumber: normalized, pin, transactionId: session.tx },
      })
      setPhase("success")
      // Brief success moment, then land on the ticket page.
      setTimeout(() => {
        router.push(`${bookingHref(booking.pnr)}?payment=success`)
        router.refresh()
      }, 1400)
    } catch (caught) {
      setPhase("input")
      if (caught instanceof ApiError && caught.status === 401) {
        router.push(`/login?next=${encodeURIComponent(checkoutHref(booking.pnr))}`)
        return
      }
      if (caught instanceof ApiError) {
        setError(caught.message)
        if (caught.errors) setFieldErrors(caught.errors as Record<string, string>)
        if (caught.status === 409) router.refresh()
      } else {
        setError("Payment could not be confirmed. Try again.")
      }
    }
  }

  const showModal = phase === "input" || phase === "confirming" || phase === "success"

  return (
    <div className="flex flex-col gap-6">
      <HoldCountdown
        startedAt={booking.createdAt}
        expiresAt={booking.holdExpiresAt ?? booking.createdAt}
        serverNow={serverNow}
        retryHref={retryHref}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-labelledby="journey-title"
            className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="journey-title" className="font-signage text-lg font-semibold">
                  Your journey
                </h2>
                <p className="text-sm text-muted-foreground">
                  {formatDateLong(booking.date)}
                  {booking.route?.name ? ` · ${booking.route.name}` : ""}
                </p>
              </div>
              <span className="grid size-10 place-items-center rounded-lg bg-coach/10 text-coach">
                <TrainFront className="size-5" />
              </span>
            </div>

            <div className="mt-5 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">From</p>
                <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
                  {booking.from?.departureTime ?? "--:--"}
                </p>
                <p className="mt-2 font-medium">{fromStation?.name ?? "Boarding station"}</p>
                <p className="text-xs text-muted-foreground">{fromStation?.code}</p>
              </div>
              <ArrowRight aria-hidden className="hidden size-5 text-coach sm:block" />
              <div className="sm:text-right">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">To</p>
                <p className="font-signage text-3xl leading-none font-semibold tabular-nums">
                  {booking.to?.arrivalTime ?? "--:--"}
                </p>
                <p className="mt-2 font-medium">{toStation?.name ?? "Destination"}</p>
                <p className="text-xs text-muted-foreground">{toStation?.code}</p>
              </div>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 pt-4 text-sm">
              <Ticket className="size-4 text-coach" />
              <span className="font-medium">{booking.train?.name ?? "Train booking"}</span>
              {booking.train?.number ? <span className="text-muted-foreground">· {booking.train.number}</span> : null}
              {seatClass ? <span className="text-muted-foreground">· {seatClassName(seatClass)}</span> : null}
              <span className="font-mono text-muted-foreground">· PNR {booking.pnr}</span>
            </p>
          </section>

          <section aria-labelledby="passengers-title">
            <h2 id="passengers-title" className="font-signage text-lg font-semibold">
              Passengers
            </h2>
            <div className="mt-3 overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground uppercase">
                  <tr className="border-b border-border/70">
                    <th scope="col" className="px-4 py-2.5 font-medium">Seat</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Class</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Name</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Mobile</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.seats.map((seat) => (
                    <tr key={`${seat.coachCode}-${seat.seatNo}`} className="border-b border-border/50 last:border-0">
                      <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                        {seat.coachCode}-{seat.seatNo}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{seatClassName(seat.class)}</td>
                      <td className="px-4 py-3">{seat.passengerName}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">{seat.passengerPhone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            aria-labelledby="payment-title"
            className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
          >
            <h2 id="payment-title" className="font-signage text-lg font-semibold">
              Payment method
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose a mobile wallet to pay for this booking. This is a demo payment screen — no real money is charged.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {METHODS.map((opt) => {
                const selected = method === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setMethod(opt.id)}
                    className={cn(
                      "flex items-center gap-4 rounded-xl border-2 p-4 text-left transition",
                      selected ? `${opt.border} ${opt.logoBg}` : "border-border bg-background hover:border-foreground/20"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-12 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white",
                        opt.bg
                      )}
                      aria-hidden
                    >
                      {opt.id === "bkash" ? "b" : "N"}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-base font-bold", selected ? opt.tint : "text-foreground")}>
                        {opt.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Pay with your {opt.name} account
                      </span>
                    </span>
                    <span
                      className={cn(
                        "ml-auto grid size-5 shrink-0 place-items-center rounded-full border-2",
                        selected ? `${opt.border} ${opt.bg}` : "border-muted-foreground/40"
                      )}
                      aria-hidden
                    >
                      {selected ? <span className="size-2 rounded-full bg-white" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>

            <ul className="mt-5 flex flex-col gap-2.5 border-t border-border/70 pt-4 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-coach" />
                Demo only: no real money is charged and your real PIN is never needed.
              </li>
              <li className="flex items-start gap-2">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-coach" />
                Your booking is confirmed only after the server verifies this payment.
              </li>
            </ul>
          </section>
        </div>

        <aside
          aria-labelledby="summary-title"
          className="flex h-fit flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 lg:sticky lg:top-24"
        >
          <div>
            <h2 id="summary-title" className="font-signage text-lg font-semibold">
              Payment summary
            </h2>
            <p className="text-sm text-muted-foreground">
              {booking.seats.length} seat{booking.seats.length === 1 ? "" : "s"}
              {seatClass ? ` · ${seatClassName(seatClass)}` : ""}
            </p>
          </div>

          <dl className="flex flex-col gap-1.5 border-t border-border/70 pt-3 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">
                {formatTaka(booking.farePerSeat)} × {booking.seats.length}
              </dt>
              <dd className="tabular-nums">{formatTaka(fareTotal)}</dd>
            </div>
            {booking.serviceCharge ? (
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Service charge</dt>
                <dd className="tabular-nums">{formatTaka(booking.serviceCharge)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2 pt-1 text-base font-semibold">
              <dt>To pay</dt>
              <dd className="font-signage tabular-nums">{formatTaka(booking.totalAmount)}</dd>
            </div>
          </dl>

          <FormAlert message={error && !showModal ? error : null} />

          <Button size="lg" onClick={startPayment} disabled={phase === "starting"} className="h-11 w-full text-base">
            {phase === "starting" ? (
              <>
                <Spinner /> Opening {m.name}…
              </>
            ) : (
              <>
                <CreditCard /> Pay {formatTaka(booking.totalAmount)} with {m.name}
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground">
            The service charge is not refundable. If the hold runs out before payment finishes, the seats go back on sale.
          </p>

          <Link
            href={bookingHref(booking.pnr)}
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-coach hover:underline"
          >
            <ArrowLeft className="size-4" /> Back to booking
          </Link>
        </aside>
      </div>

      {showModal && session ? (
        <WalletPaymentModal
          method={methodMeta(session.provider)}
          amount={booking.totalAmount}
          pnr={booking.pnr}
          phase={phase}
          walletNumber={walletNumber}
          pin={pin}
          error={error}
          fieldErrors={fieldErrors}
          onWalletNumberChange={setWalletNumber}
          onPinChange={setPin}
          onClose={() => {
            if (phase === "confirming" || phase === "success") return
            setPhase("idle")
            setError(null)
            setFieldErrors({})
            setPin("")
          }}
          onConfirm={confirmPayment}
        />
      ) : null}
    </div>
  )
}

function WalletPaymentModal({
  method,
  amount,
  pnr,
  phase,
  walletNumber,
  pin,
  error,
  fieldErrors,
  onWalletNumberChange,
  onPinChange,
  onClose,
  onConfirm,
}: {
  method: (typeof METHODS)[number]
  amount: number
  pnr: string
  phase: Phase
  walletNumber: string
  pin: string
  error: string | null
  fieldErrors: Record<string, string>
  onWalletNumberChange: (v: string) => void
  onPinChange: (v: string) => void
  onClose: () => void
  onConfirm: () => void
}) {
  const busy = phase === "confirming"
  const done = phase === "success"

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`${method.name} payment`}>
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className={cn("relative px-6 py-5 text-white", method.bg)}>
          <button
            type="button"
            onClick={onClose}
            disabled={busy || done}
            className="absolute top-4 right-4 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white disabled:opacity-40"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl bg-white/20 text-2xl font-extrabold">
              {method.id === "bkash" ? "b" : "N"}
            </span>
            <div>
              <p className="text-xl font-extrabold tracking-tight">{method.name}</p>
              <p className="text-sm text-white/85">Secure Payment</p>
            </div>
          </div>
        </div>

        {/* Merchant / amount */}
        <div className="border-b border-gray-100 bg-gray-50 px-6 py-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">Merchant</p>
              <p className="font-semibold text-gray-800">Rail Jatri</p>
              <p className="mt-0.5 font-mono text-xs text-gray-500">PNR {pnr}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">Amount</p>
              <p className={cn("text-2xl font-extrabold tabular-nums", method.tint)}>{formatTaka(amount)}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {done ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className={cn("grid size-16 place-items-center rounded-full text-white", method.bg)}>
                <CheckCircle2 className="size-9" />
              </span>
              <p className="text-xl font-bold text-gray-900">Payment successful</p>
              <p className="text-sm text-gray-600">
                Your {method.name} payment of <span className="font-semibold">{formatTaka(amount)}</span> was received.
                Taking you to your ticket…
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-gray-600">
                Enter your {method.name} account number and PIN to confirm.{" "}
                <span className="font-medium text-gray-800">Demo only — do not use your real PIN.</span>
              </p>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="wallet-number" className="text-gray-700">
                  {method.numberLabel}
                </Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="wallet-number"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={method.numberPlaceholder}
                    value={walletNumber}
                    onChange={(e) => onWalletNumberChange(e.target.value.replace(/[^\d\s-]/g, "").slice(0, 14))}
                    className={cn(
                      "h-11 border-gray-300 bg-white pl-9 text-base text-gray-900 placeholder:text-gray-400",
                      fieldErrors.walletNumber ? "border-red-400" : ""
                    )}
                    maxLength={14}
                  />
                </div>
                {fieldErrors.walletNumber ? (
                  <p className="text-xs text-red-600">{fieldErrors.walletNumber}</p>
                ) : (
                  <p className="text-xs text-gray-500">11 digits, e.g. 01712345678</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="wallet-pin" className="text-gray-700">
                  {method.pinLabel}
                </Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="wallet-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter 4 digit PIN"
                    value={pin}
                    onChange={(e) => onPinChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    className={cn(
                      "h-11 border-gray-300 bg-white pl-9 text-base tracking-widest text-gray-900 placeholder:tracking-normal placeholder:text-gray-400",
                      fieldErrors.pin ? "border-red-400" : ""
                    )}
                    maxLength={4}
                  />
                </div>
                {fieldErrors.pin ? (
                  <p className="text-xs text-red-600">{fieldErrors.pin}</p>
                ) : (
                  <p className="text-xs text-gray-500">Demo PIN (4 digits). Never enter your real PIN.</p>
                )}
              </div>

              {error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                  {error}
                </div>
              ) : null}

              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={cn(
                  "mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-base font-bold text-white transition disabled:opacity-70",
                  method.bg
                )}
              >
                {busy ? (
                  <>
                    <Spinner className="text-white" /> Confirming payment…
                  </>
                ) : (
                  <>Confirm &amp; Pay {formatTaka(amount)}</>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="text-center text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-40"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 bg-gray-50 px-6 py-3 text-center text-[11px] text-gray-500">
          <span className="inline-flex items-center gap-1">
            <LockKeyhole className="size-3" /> Secured demo payment · Rail Jatri
          </span>
        </div>
      </div>
    </div>
  )
}