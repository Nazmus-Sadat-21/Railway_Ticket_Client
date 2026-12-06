"use client"

import { ArrowLeft, Armchair, RefreshCw, Timer, UserRound } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { z } from "zod"

import { AuthField } from "@/components/auth/auth-field"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { Button } from "@/components/ui/button"
import { ApiError, apiFetch } from "@/lib/api"
import {
  bookingHref,
  passengerSchema,
  seatKey,
  type CreateBookingResponse,
  type PassengerInput,
  type PickedSeat,
  type SeatMapCoach,
  type SeatMapSeat,
  type SeatStatus,
} from "@/lib/booking"
import { SEAT_CLASSES, seatClassName, type SeatClass } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"
import { cn } from "@/lib/utils"

type PassengerErrors = Record<
  string,
  { passengerName?: string; passengerPhone?: string }
>

/**
 * Seat selection, then passenger details, then a hold (POST /api/bookings).
 * The server re-checks every seat atomically; this screen only shows the latest map it was given.
 */
export function SeatBooking({
  tripId,
  from,
  to,
  coaches,
  fares,
  initialClass,
  defaultPhone,
  rules,
}: {
  tripId: string
  from: string
  to: string
  coaches: SeatMapCoach[]
  fares: Partial<Record<SeatClass, number>>
  initialClass?: SeatClass
  defaultPhone: string
  rules: {
    maxSeatsPerBooking: number
    holdMinutes: number
    serviceCharge: number
  }
}) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()

  const classes = SEAT_CLASSES.filter((code) =>
    coaches.some((coach) => coach.class === code)
  )
  const [activeClass, setActiveClass] = useState<SeatClass | undefined>(
    initialClass && classes.includes(initialClass) ? initialClass : classes[0]
  )
  const classCoaches = coaches.filter((coach) => coach.class === activeClass)
  const [coachCode, setCoachCode] = useState<string | undefined>(
    classCoaches[0]?.coachCode
  )
  const activeCoach =
    classCoaches.find((coach) => coach.coachCode === coachCode) ??
    classCoaches[0] ??
    null

  const [picked, setPicked] = useState<PickedSeat[]>([])
  const [step, setStep] = useState<"seats" | "passengers">("seats")
  const [passengers, setPassengers] = useState<Record<string, PassengerInput>>(
    {}
  )
  const [errors, setErrors] = useState<PassengerErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const statusBySeat = useMemo(() => {
    const map = new Map<string, SeatStatus>()
    for (const coach of coaches) {
      for (const seat of coach.seats) {
        map.set(
          seatKey({ coachCode: coach.coachCode, seatNo: seat.seatNo }),
          seat.status
        )
      }
    }
    return map
  }, [coaches])

  // After a refresh, drop any picked seat that someone else has taken in the meantime.
  const selected = picked.filter(
    (seat) => statusBySeat.get(seatKey(seat)) === "AVAILABLE"
  )
  const lostSeats = picked.length - selected.length
  const selectedKeys = new Set(selected.map(seatKey))
  const atLimit = selected.length >= rules.maxSeatsPerBooking

  const fare = activeClass ? fares[activeClass] : undefined
  const subtotal = fare !== undefined ? fare * selected.length : null
  const serviceCharge = rules.serviceCharge * selected.length
  const total = subtotal !== null ? subtotal + serviceCharge : null

  function refreshSeats() {
    startRefresh(() => router.refresh())
  }

  function chooseClass(code: SeatClass) {
    if (code === activeClass) return
    setActiveClass(code)
    setCoachCode(coaches.find((coach) => coach.class === code)?.coachCode)
    // A booking holds one class only, so switching starts the selection again.
    setPicked([])
    setFormError(null)
  }

  function toggleSeat(coach: SeatMapCoach, seat: SeatMapSeat) {
    const key = seatKey({ coachCode: coach.coachCode, seatNo: seat.seatNo })
    setFormError(null)
    if (selectedKeys.has(key)) {
      setPicked(selected.filter((entry) => seatKey(entry) !== key))
      return
    }
    if (seat.status !== "AVAILABLE" || atLimit) return
    setPicked([
      ...selected,
      { coachCode: coach.coachCode, seatNo: seat.seatNo, class: coach.class },
    ])
  }

  function goToPassengers() {
    if (!selected.length) return
    setPassengers((current) => {
      const next: Record<string, PassengerInput> = {}
      for (const seat of selected) {
        const key = seatKey(seat)
        next[key] = current[key] ?? {
          passengerName: "",
          passengerPhone: defaultPhone,
        }
      }
      return next
    })
    setErrors({})
    setFormError(null)
    setStep("passengers")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function updatePassenger(
    key: string,
    field: keyof PassengerInput,
    value: string
  ) {
    setPassengers((current) => ({
      ...current,
      [key]: { ...current[key], [field]: value },
    }))
    if (errors[key]?.[field]) {
      setErrors((current) => ({
        ...current,
        [key]: { ...current[key], [field]: undefined },
      }))
    }
  }

  async function holdSeats(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const nextErrors: PassengerErrors = {}
    const seats = selected.map((seat) => {
      const key = seatKey(seat)
      const result = passengerSchema.safeParse(passengers[key] ?? {})
      if (!result.success) {
        const { fieldErrors } = z.flattenError(result.error)
        nextErrors[key] = {
          passengerName: fieldErrors.passengerName?.[0],
          passengerPhone: fieldErrors.passengerPhone?.[0],
        }
        return null
      }
      return { coachCode: seat.coachCode, seatNo: seat.seatNo, ...result.data }
    })

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      setFormError("Check the passenger details below.")
      return
    }

    setSubmitting(true)
    try {
      const response = await apiFetch<CreateBookingResponse>("/bookings", {
        json: { tripId, from, to, seats },
      })
      // Keep the button busy while the hold page loads.
      router.push(bookingHref(response.booking.pnr))
    } catch (error) {
      setSubmitting(false)
      if (error instanceof ApiError && error.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(`/trips/${tripId}/seats?from=${from}&to=${to}`)}`
        )
        return
      }
      setFormError(
        error instanceof ApiError
          ? error.message
          : "That didn't work. Try again."
      )
      if (error instanceof ApiError && error.status === 409) {
        // A seat was taken while the passenger typed. Show the fresh map.
        setStep("seats")
        refreshSeats()
      }
    }
  }

  if (!classes.length || !activeClass) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center">
        <p className="font-signage text-lg font-semibold">
          No seats are sold online on this trip
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Every seat on this train is kept for station counters. Try another
          train on the same day.
        </p>
      </div>
    )
  }

  const summary = (
    <aside
      aria-label="Your selection"
      className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 lg:sticky lg:top-24"
    >
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Class
        </p>
        <p className="font-signage text-lg font-semibold">
          {seatClassName(activeClass)}
        </p>
        <p className="text-sm text-muted-foreground">
          {fare !== undefined
            ? `${formatTaka(fare)} per seat`
            : "Fare shown after the hold"}
        </p>
      </div>

      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Seats ({selected.length} of {rules.maxSeatsPerBooking})
        </p>
        {selected.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {selected.map((seat) => (
              <li
                key={seatKey(seat)}
                className="rounded-md bg-coach/10 px-2 py-1 font-mono text-sm font-semibold text-coach"
              >
                {seatKey(seat)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a seat on the coach map.
          </p>
        )}
      </div>

      <dl className="flex flex-col gap-1.5 border-t border-border/70 pt-3 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Fare</dt>
          <dd className="tabular-nums">
            {subtotal !== null ? formatTaka(subtotal) : "—"}
          </dd>
        </div>
        {rules.serviceCharge ? (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Service charge</dt>
            <dd className="tabular-nums">{formatTaka(serviceCharge)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-2 pt-1 text-base font-semibold">
          <dt>Total</dt>
          <dd className="font-signage tabular-nums">
            {total !== null ? formatTaka(total) : "—"}
          </dd>
        </div>
      </dl>

      {step === "seats" ? (
        <Button
          size="lg"
          onClick={goToPassengers}
          disabled={!selected.length}
          className="h-11"
        >
          Continue to passenger details
        </Button>
      ) : null}

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Timer className="mt-0.5 size-3.5 shrink-0" />
        Seats are held for {rules.holdMinutes} minutes once you confirm the
        passengers. Pay within that time or the seats go back on sale.
      </p>
    </aside>
  )

  if (step === "passengers") {
    return (
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <form noValidate onSubmit={holdSeats} className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-signage text-xl font-semibold">
              Passenger details
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setStep("seats")
                setFormError(null)
              }}
              disabled={submitting}
            >
              <ArrowLeft /> Change seats
            </Button>
          </div>
          <p className="-mt-3 text-sm text-muted-foreground">
            Enter the name as it appears on each traveller&apos;s NID or birth
            certificate. Staff may check it on board.
          </p>

          <FormAlert message={formError} />

          <ol className="flex flex-col gap-4">
            {selected.map((seat, index) => {
              const key = seatKey(seat)
              const values = passengers[key] ?? {
                passengerName: "",
                passengerPhone: "",
              }
              return (
                <li
                  key={key}
                  className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
                >
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span className="grid size-7 place-items-center rounded-lg bg-coach/10 text-coach">
                      <UserRound className="size-4" />
                    </span>
                    Passenger {index + 1}
                    <span className="font-mono text-coach">· Seat {key}</span>
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <AuthField
                      id={`name-${key}`}
                      label="Full name"
                      autoComplete={index === 0 ? "name" : "off"}
                      value={values.passengerName}
                      onChange={(event) =>
                        updatePassenger(
                          key,
                          "passengerName",
                          event.target.value
                        )
                      }
                      error={errors[key]?.passengerName}
                    />
                    <AuthField
                      id={`phone-${key}`}
                      label="Mobile number"
                      type="tel"
                      inputMode="tel"
                      autoComplete={index === 0 ? "tel-national" : "off"}
                      placeholder="01712345678"
                      value={values.passengerPhone}
                      onChange={(event) =>
                        updatePassenger(
                          key,
                          "passengerPhone",
                          event.target.value
                        )
                      }
                      error={errors[key]?.passengerPhone}
                      hint={
                        index === 0 && defaultPhone
                          ? "Filled in from your profile."
                          : undefined
                      }
                    />
                  </div>
                </li>
              )
            })}
          </ol>

          <SubmitButton pending={submitting} pendingLabel="Holding your seats…">
            Hold{" "}
            {selected.length === 1
              ? "this seat"
              : `these ${selected.length} seats`}
          </SubmitButton>
        </form>
        {summary}
      </div>
    )
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <FormAlert message={formError} />

        {lostSeats > 0 ? (
          <p className="rounded-lg border border-mustard/50 bg-mustard/15 px-3.5 py-2.5 text-sm">
            {lostSeats === 1
              ? "A seat you picked was"
              : `${lostSeats} seats you picked were`}{" "}
            taken by another passenger. Choose again.
          </p>
        ) : null}

        <div>
          <h2 id="class-label" className="text-sm font-medium">
            Class
          </h2>
          <div
            role="tablist"
            aria-labelledby="class-label"
            className="mt-2 flex flex-wrap gap-1.5"
          >
            {classes.map((code) => {
              const available = coaches
                .filter((coach) => coach.class === code)
                .reduce(
                  (sum, coach) =>
                    sum +
                    coach.seats.filter((s) => s.status === "AVAILABLE").length,
                  0
                )
              const active = code === activeClass
              return (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => chooseClass(code)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    active
                      ? "bg-coach text-white dark:text-ink"
                      : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground"
                  )}
                >
                  {seatClassName(code)}
                  <span
                    className={cn(
                      "ml-1.5 text-xs",
                      active ? "opacity-85" : "opacity-70"
                    )}
                  >
                    {fares[code] !== undefined ? formatTaka(fares[code]) : ""} ·{" "}
                    {available} free
                  </span>
                </button>
              )
            })}
          </div>
          {classes.length > 1 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              One class per booking. Switching class clears the seats you
              picked.
            </p>
          ) : null}
        </div>

        {classCoaches.length > 1 ? (
          <div>
            <h2 id="coach-label" className="text-sm font-medium">
              Coach
            </h2>
            <div
              role="tablist"
              aria-labelledby="coach-label"
              className="mt-2 flex flex-wrap gap-1.5"
            >
              {classCoaches.map((coach) => {
                const active = coach.coachCode === activeCoach?.coachCode
                const free = coach.seats.filter(
                  (seat) => seat.status === "AVAILABLE"
                ).length
                const mine = selected.filter(
                  (seat) => seat.coachCode === coach.coachCode
                ).length
                return (
                  <button
                    key={coach.coachCode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCoachCode(coach.coachCode)}
                    className={cn(
                      "flex flex-col items-start rounded-lg px-3 py-1.5 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      active
                        ? "bg-foreground text-background"
                        : "bg-card ring-1 ring-border hover:ring-coach/50"
                    )}
                  >
                    <span className="font-mono text-sm font-semibold">
                      {coach.coachCode}
                    </span>
                    <span
                      className={cn(
                        "text-xs",
                        active ? "opacity-75" : "text-muted-foreground"
                      )}
                    >
                      {free} free{mine ? ` · ${mine} yours` : ""}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {activeCoach ? (
          <section
            aria-label={`Coach ${activeCoach.coachCode} seat map`}
            className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-signage text-lg font-semibold">
                Coach <span className="font-mono">{activeCoach.coachCode}</span>
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {seatClassName(activeCoach.class)}
                </span>
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshSeats}
                disabled={refreshing}
              >
                <RefreshCw className={cn(refreshing && "animate-spin")} />
                {refreshing ? "Refreshing…" : "Refresh seats"}
              </Button>
            </div>

            <SeatLegend />

            <CoachGrid
              coach={activeCoach}
              selectedKeys={selectedKeys}
              atLimit={atLimit}
              onToggle={toggleSeat}
            />

            {atLimit ? (
              <p className="mt-4 text-center text-sm text-muted-foreground">
                You have picked the most seats one booking allows (
                {rules.maxSeatsPerBooking}).
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      {summary}
    </div>
  )
}

const STATUS_LABEL: Record<SeatStatus, string> = {
  AVAILABLE: "available",
  HELD: "on hold for another passenger",
  BOOKED: "booked",
}

function SeatLegend() {
  const items = [
    { label: "Available", className: "bg-card ring-1 ring-border" },
    { label: "Your seat", className: "bg-coach" },
    { label: "On hold", className: "bg-mustard/40" },
    { label: "Booked", className: "bg-muted-foreground/25" },
  ]
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn("size-3.5 rounded", item.className)}
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** Lays seats out by their row and column, with an aisle down the middle of wide coaches. */
function CoachGrid({
  coach,
  selectedKeys,
  atLimit,
  onToggle,
}: {
  coach: SeatMapCoach
  selectedKeys: Set<string>
  atLimit: boolean
  onToggle: (coach: SeatMapCoach, seat: SeatMapSeat) => void
}) {
  // The API sorts seat numbers as text (1, 10, 11, 2…). Row order keeps Tab moving seat by seat.
  const seats = [...coach.seats].sort(
    (a, b) => a.row - b.row || a.column - b.column
  )
  const columns = Math.max(1, ...seats.map((seat) => seat.column))
  const aisleAfter = columns > 2 ? Math.ceil(columns / 2) : 0
  const tracks: string[] = []
  for (let column = 1; column <= columns; column += 1) {
    tracks.push("minmax(2.25rem, 3rem)")
    if (column === aisleAfter) tracks.push("minmax(0.75rem, 1.5rem)")
  }

  return (
    <div className="mt-5 overflow-x-auto pb-1">
      <p className="mb-3 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Armchair className="mr-1 inline size-3.5 align-[-2px]" /> Front of
        coach
      </p>
      <div
        role="group"
        aria-label={`Seats in coach ${coach.coachCode}`}
        className="mx-auto grid w-max gap-2"
        style={{ gridTemplateColumns: tracks.join(" ") }}
      >
        {seats.map((seat) => {
          const key = seatKey({
            coachCode: coach.coachCode,
            seatNo: seat.seatNo,
          })
          const isSelected = selectedKeys.has(key)
          const unavailable = seat.status !== "AVAILABLE"
          const blocked = !isSelected && (unavailable || atLimit)
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(coach, seat)}
              disabled={unavailable}
              aria-pressed={isSelected}
              aria-disabled={blocked || undefined}
              aria-label={`Seat ${key}, ${isSelected ? "selected" : STATUS_LABEL[seat.status]}`}
              title={`Seat ${key}`}
              style={{
                gridRow: seat.row,
                gridColumn:
                  seat.column +
                  (aisleAfter && seat.column > aisleAfter ? 1 : 0),
              }}
              className={cn(
                "grid h-10 place-items-center rounded-lg text-xs font-semibold tabular-nums transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                isSelected && "bg-coach text-white shadow-sm dark:text-ink",
                !isSelected &&
                  seat.status === "AVAILABLE" &&
                  "bg-card ring-1 ring-border hover:bg-coach/10 hover:ring-coach",
                seat.status === "HELD" &&
                  "cursor-not-allowed bg-mustard/40 text-ink/50",
                seat.status === "BOOKED" &&
                  "cursor-not-allowed bg-muted-foreground/25 text-muted-foreground/60",
                !isSelected &&
                  seat.status === "AVAILABLE" &&
                  atLimit &&
                  "cursor-not-allowed opacity-50"
              )}
            >
              {seat.seatNo}
            </button>
          )
        })}
      </div>
    </div>
  )
}
