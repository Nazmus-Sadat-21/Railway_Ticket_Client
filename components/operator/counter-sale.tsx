"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CircleCheckBig, RefreshCw, Timer, UserRound } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { z } from "zod"

import { AuthField } from "@/components/auth/auth-field"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { CoachGrid, SeatLegend } from "@/components/booking/coach-grid"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, apiFetch } from "@/lib/api"
import {
  passengerSchema,
  seatKey,
  type BookingDetail,
  type PassengerInput,
  type PickedSeat,
  type SeatMapCoach,
  type SeatMapSeat,
  type SeatStatus,
} from "@/lib/booking"
import { SEAT_CLASSES, seatClassName, type SeatClass } from "@/lib/data/classes"
import {
  counterSaleHref,
  operatorManifestHref,
  type CounterSeatMapResponse,
  type OperatorTrip,
} from "@/lib/operator"
import { formatClock, formatTaka } from "@/lib/site"
import { formatDateLong, formatDateShort } from "@/lib/time"
import {
  isBookable,
  type BookingRules,
  type TripDetail,
  type TripDetailResponse,
  type TripSearchResponse,
  type TripStop,
} from "@/lib/trips"
import { normalizeBdPhone, phoneRules } from "@/lib/validators"
import { cn } from "@/lib/utils"

type PassengerErrors = Record<string, { passengerName?: string; passengerPhone?: string }>
type ContactErrors = { contactPhone?: string; contactEmail?: string }
type Step = "seats" | "passengers" | "done"

const emailRule = z.email("Enter a valid email address.")

/**
 * Counter sale: pick a trip, a segment and seats from the offline quota, then record
 * a cash booking. The API confirms it immediately and issues the QR tickets.
 */
export function CounterSale({
  trips,
  initialTripId,
  stationCode,
}: {
  trips: OperatorTrip[]
  initialTripId?: string
  stationCode?: string
}) {
  const router = useRouter()
  const initial = trips.some((trip) => trip.id === initialTripId) ? initialTripId : undefined

  const [tripId, setTripId] = useState(initial ?? "")
  const [trip, setTrip] = useState<TripDetail | null>(null)
  const [rules, setRules] = useState<BookingRules | null>(null)
  const [loadingTrip, setLoadingTrip] = useState(Boolean(initial))
  const [tripError, setTripError] = useState<string | null>(null)

  const [fromCode, setFromCode] = useState("")
  const [toCode, setToCode] = useState("")

  const [seatMap, setSeatMap] = useState<CounterSeatMapResponse["seatMap"] | null>(null)
  const [fares, setFares] = useState<Partial<Record<SeatClass, number>>>({})
  const [faresAreFullRoute, setFaresAreFullRoute] = useState(false)
  const [loadingSeats, setLoadingSeats] = useState(false)
  const [seatError, setSeatError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [activeClass, setActiveClass] = useState<SeatClass | undefined>(undefined)
  const [coachCode, setCoachCode] = useState<string | undefined>(undefined)
  const [picked, setPicked] = useState<PickedSeat[]>([])
  const [passengers, setPassengers] = useState<Record<string, PassengerInput>>({})
  const [errors, setErrors] = useState<PassengerErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [contactPhone, setContactPhone] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [contactErrors, setContactErrors] = useState<ContactErrors>({})

  const [step, setStep] = useState<Step>("seats")
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState<BookingDetail | null>(null)

  const selectedTrip = trips.find((entry) => entry.id === tripId) ?? null
  const tripClosed = selectedTrip ? !isBookable(selectedTrip.status) : false
  const noQuota = selectedTrip ? selectedTrip.offlineQuota <= 0 : false

  useEffect(() => {
    if (!tripId) return

    let cancelled = false
    apiFetch<TripDetailResponse>(`/trips/${tripId}`)
      .then(({ trip: detail, rules: bookingRules }) => {
        if (cancelled) return
        const stops = detail.route.stops.filter((stop) => stop.station)
        if (stops.length < 2) {
          setTripError("This trip needs at least two stations before seats can be sold.")
          return
        }

        const stationStop = stationCode
          ? stops.find((stop) => stop.station?.code === stationCode)
          : undefined
        const last = stops[stops.length - 1]
        const start =
          stationStop && stationStop.idx < last.idx ? stationStop : stops[0]

        setTrip(detail)
        setRules(bookingRules)
        setFromCode(start.station?.code ?? "")
        setToCode(last.station?.code ?? "")
        setLoadingSeats(true)
      })
      .catch((caught) => {
        if (cancelled) return
        setTripError(
          caught instanceof ApiError ? caught.message : "The trip details could not load."
        )
      })
      .finally(() => {
        if (!cancelled) setLoadingTrip(false)
      })

    return () => {
      cancelled = true
    }
  }, [tripId, stationCode])

  useEffect(() => {
    if (!trip || !fromCode || !toCode || fromCode === toCode) return

    let cancelled = false
    const segment = new URLSearchParams({ from: fromCode, to: toCode })
    const search = new URLSearchParams({ from: fromCode, to: toCode, date: trip.date })

    Promise.all([
      apiFetch<CounterSeatMapResponse>(`/operator/trips/${trip.id}/seats?${segment.toString()}`),
      apiFetch<TripSearchResponse>(`/trips/search?${search.toString()}`).catch(() => null),
    ])
      .then(([map, searchData]) => {
        if (cancelled) return
        setSeatMap(map.seatMap)
        setPicked([])

        const match = searchData?.trips.find((entry) => entry.id === trip.id)
        const next: Partial<Record<SeatClass, number>> = {}
        for (const entry of match?.classes ?? []) next[entry.code] = entry.fare
        if (match) {
          setFares(next)
          setFaresAreFullRoute(false)
        } else {
          const fallback: Partial<Record<SeatClass, number>> = {}
          for (const entry of trip.classes) fallback[entry.code] = entry.fare
          setFares(fallback)
          setFaresAreFullRoute(true)
        }
      })
      .catch((caught) => {
        if (cancelled) return
        setSeatMap(null)
        setSeatError(
          caught instanceof ApiError
            ? caught.message
            : "The counter seat map could not load. Try again."
        )
      })
      .finally(() => {
        if (!cancelled) setLoadingSeats(false)
      })

    return () => {
      cancelled = true
    }
  }, [trip, fromCode, toCode, refreshTick])

  const coaches = useMemo(() => seatMap?.coaches ?? [], [seatMap])
  const classes = SEAT_CLASSES.filter((code) => coaches.some((coach) => coach.class === code))
  const effectiveClass =
    activeClass && classes.includes(activeClass) ? activeClass : classes[0]
  const classCoaches = coaches.filter((coach) => coach.class === effectiveClass)
  const activeCoach =
    classCoaches.find((coach) => coach.coachCode === coachCode) ?? classCoaches[0] ?? null

  const statusBySeat = useMemo(() => {
    const map = new Map<string, SeatStatus>()
    for (const coach of coaches) {
      for (const seat of coach.seats) {
        map.set(seatKey({ coachCode: coach.coachCode, seatNo: seat.seatNo }), seat.status)
      }
    }
    return map
  }, [coaches])

  const selected = picked.filter((seat) => statusBySeat.get(seatKey(seat)) === "AVAILABLE")
  const lostSeats = picked.length - selected.length
  const selectedKeys = new Set(selected.map(seatKey))
  const maxSeats = rules?.maxSeatsPerBooking ?? 10
  const atLimit = selected.length >= maxSeats

  const fare = effectiveClass ? fares[effectiveClass] : undefined
  const subtotal = fare !== undefined ? fare * selected.length : null
  const servicePerSeat = rules?.serviceCharge ?? 0
  const serviceTotal = servicePerSeat * selected.length
  const total = subtotal !== null ? subtotal + serviceTotal : null

  function chooseClass(code: SeatClass) {
    if (code === effectiveClass) return
    setActiveClass(code)
    setCoachCode(coaches.find((coach) => coach.class === code)?.coachCode)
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
    if (!selected.length || !trip) return
    setPassengers((current) => {
      const next: Record<string, PassengerInput> = {}
      for (const seat of selected) {
        const key = seatKey(seat)
        next[key] = current[key] ?? { passengerName: "", passengerPhone: "" }
      }
      return next
    })
    setErrors({})
    setContactErrors({})
    setFormError(null)
    setStep("passengers")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function updatePassenger(key: string, field: keyof PassengerInput, value: string) {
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

  async function recordSale(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trip) return
    setFormError(null)

    const nextErrors: PassengerErrors = {}
    const seats = selected.map((seat) => {
      const key = seatKey(seat)
      const parsed = passengerSchema.safeParse(passengers[key] ?? {})
      if (!parsed.success) {
        const { fieldErrors } = z.flattenError(parsed.error)
        nextErrors[key] = {
          passengerName: fieldErrors.passengerName?.[0],
          passengerPhone: fieldErrors.passengerPhone?.[0],
        }
        return null
      }
      return {
        coachCode: seat.coachCode,
        seatNo: seat.seatNo,
        passengerName: parsed.data.passengerName,
        passengerPhone: parsed.data.passengerPhone,
      }
    })

    const nextContactErrors: ContactErrors = {}
    if (contactPhone.trim()) {
      const parsed = phoneRules.safeParse(contactPhone)
      if (!parsed.success) nextContactErrors.contactPhone = parsed.error.issues[0]?.message
    }
    if (contactEmail.trim()) {
      const parsed = emailRule.safeParse(contactEmail.trim())
      if (!parsed.success) nextContactErrors.contactEmail = parsed.error.issues[0]?.message
    }

    if (Object.keys(nextErrors).length || Object.keys(nextContactErrors).length) {
      setErrors(nextErrors)
      setContactErrors(nextContactErrors)
      setFormError("Check the passenger and contact details below.")
      return
    }

    setSubmitting(true)
    try {
      const response = await apiFetch<{ booking: BookingDetail }>("/operator/counter-sales", {
        method: "POST",
        json: {
          tripId: trip.id,
          from: fromCode,
          to: toCode,
          seats,
          ...(contactPhone.trim() ? { contactPhone: normalizeBdPhone(contactPhone) } : {}),
          ...(contactEmail.trim() ? { contactEmail: contactEmail.trim().toLowerCase() } : {}),
        },
      })
      setBooking(response.booking)
      setStep("done")
      setPicked([])
      setPassengers({})
      setContactPhone("")
      setContactEmail("")
      router.refresh()
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(counterSaleHref(trip.id))}`
        )
        return
      }
      setFormError(
        caught instanceof ApiError ? caught.message : "That didn't work. Try again."
      )
      if (caught instanceof ApiError && caught.status === 409) {
        // A seat went while the clerk typed. Show the current counter map.
        setStep("seats")
        refreshSeats()
      }
    } finally {
      setSubmitting(false)
    }
  }

  function resetSale() {
    setBooking(null)
    setStep("seats")
    setPicked([])
    setPassengers({})
    setErrors({})
    setContactErrors({})
    setFormError(null)
    setContactPhone("")
    setContactEmail("")
    refreshSeats()
  }

  const stops: TripStop[] = trip?.route.stops.filter((stop) => stop.station) ?? []
  const fromStop = stops.find((stop) => stop.station?.code === fromCode)
  const toStop = stops.find((stop) => stop.station?.code === toCode)
  const lastStop = stops[stops.length - 1]
  const fromOptions = stops.filter((stop) => stop.idx < (lastStop?.idx ?? 0))
  const toOptions = fromStop
    ? stops.filter((stop) => stop.idx > fromStop.idx)
    : []

  function resetSeatMap() {
    setSeatMap(null)
    setFares({})
    setSeatError(null)
    setPicked([])
    setActiveClass(undefined)
    setCoachCode(undefined)
    setLoadingSeats(true)
  }

  function changeTrip(id: string) {
    setTripId(id)
    setTrip(null)
    setRules(null)
    setTripError(null)
    setLoadingTrip(Boolean(id))
    resetSeatMap()
    setLoadingSeats(false)
    setFromCode("")
    setToCode("")
    setPassengers({})
    setErrors({})
    setContactErrors({})
    setFormError(null)
    setStep("seats")
    setBooking(null)
  }

  function refreshSeats() {
    setSeatError(null)
    setLoadingSeats(true)
    setRefreshTick((value) => value + 1)
  }

  function changeFrom(code: string) {
    const stop = stops.find((entry) => entry.station?.code === code)
    const currentTo = stops.find((entry) => entry.station?.code === toCode)
    setFromCode(code)
    if (stop && (!currentTo || currentTo.idx <= stop.idx)) {
      const next = stops.find((entry) => entry.idx > stop.idx)
      setToCode(next?.station?.code ?? "")
    }
    resetSeatMap()
  }

  function changeTo(code: string) {
    setToCode(code)
    resetSeatMap()
  }

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="counter-trip-heading"
        className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-64 flex-1 flex-col gap-1.5">
            <label htmlFor="counter-trip" className="text-sm font-medium">
              Trip
            </label>
            <NativeSelect
              id="counter-trip"
              value={tripId}
              onChange={(event) => changeTrip(event.target.value)}
              className="w-full [&>select]:h-10"
            >
              <NativeSelectOption value="">Choose an upcoming trip</NativeSelectOption>
              {trips.map((entry) => (
                <NativeSelectOption key={entry.id} value={entry.id}>
                  {formatDateShort(entry.date)} · {entry.train?.name ?? "Train"}{" "}
                  {entry.train?.number ?? ""} · {entry.route?.name ?? "Route"}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          {selectedTrip ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge status={selectedTrip.status} />
              <Link
                href={operatorManifestHref(selectedTrip.id)}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Manifest
              </Link>
            </div>
          ) : null}
        </div>

        {!trips.length ? (
          <p className="mt-4 rounded-lg border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
            No upcoming trips are assigned to your station. Ask an administrator to schedule one.
          </p>
        ) : null}

        {tripClosed ? (
          <p className="mt-4 rounded-lg border border-mustard/50 bg-mustard/15 px-3.5 py-2.5 text-sm">
            This trip is {selectedTrip?.status.toLowerCase()}, so counter sales are closed.
          </p>
        ) : null}

        {noQuota && !tripClosed ? (
          <p className="mt-4 rounded-lg border border-mustard/50 bg-mustard/15 px-3.5 py-2.5 text-sm">
            This trip has no counter quota. An administrator can reserve offline seats on it.
          </p>
        ) : null}
      </section>

      {step === "done" && booking ? (
        <SaleReceipt
          booking={booking}
          trip={trip}
          fromStop={fromStop}
          toStop={toStop}
          onNewSale={resetSale}
        />
      ) : (
        <>
          {loadingTrip ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-card px-5 py-12 text-sm text-muted-foreground">
              <Spinner className="size-4" /> Loading the trip…
            </div>
          ) : tripError ? (
            <FormAlert message={tripError} />
          ) : trip ? (
            <section
              aria-labelledby="counter-segment-heading"
              className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="counter-segment-heading"
                  className="font-signage text-lg font-semibold"
                >
                  {trip.train.name}{" "}
                  <span className="font-normal text-muted-foreground">
                    {trip.train.number} · {formatDateLong(trip.date)}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground">{trip.route.name}</p>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="counter-from" className="text-sm font-medium">
                    From
                  </label>
                  <NativeSelect
                    id="counter-from"
                    value={fromCode}
                    onChange={(event) => changeFrom(event.target.value)}
                    className="w-full [&>select]:h-10"
                  >
                    {fromOptions.map((stop) => (
                      <NativeSelectOption key={stop.idx} value={stop.station?.code ?? ""}>
                        {stop.station?.name} ({stop.station?.code}) ·{" "}
                        {formatClock(stop.departureOffsetMin)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="counter-to" className="text-sm font-medium">
                    To
                  </label>
                  <NativeSelect
                    id="counter-to"
                    value={toCode}
                    onChange={(event) => changeTo(event.target.value)}
                    className="w-full [&>select]:h-10"
                  >
                    {toOptions.map((stop) => (
                      <NativeSelectOption key={stop.idx} value={stop.station?.code ?? ""}>
                        {stop.station?.name} ({stop.station?.code}) ·{" "}
                        {formatClock(stop.arrivalOffsetMin)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              {fromStop && toStop ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {fromStop.station?.name}{" "}
                  {formatClock(fromStop.departureOffsetMin)} → {toStop.station?.name}{" "}
                  {formatClock(toStop.arrivalOffsetMin)}. Counter seats only.
                </p>
              ) : null}
            </section>
          ) : null}

          {step === "passengers" ? (
            <form noValidate onSubmit={recordSale} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <div className="flex min-w-0 flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-signage text-xl font-semibold">Passenger details</h2>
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
                  Enter each traveller&apos;s name and mobile number. At least one phone number is
                  needed to reach the passenger about delays.
                </p>

                <FormAlert message={formError} />

                <ol className="flex flex-col gap-4">
                  {selected.map((seat, index) => {
                    const key = seatKey(seat)
                    const values = passengers[key] ?? { passengerName: "", passengerPhone: "" }
                    return (
                      <li key={key} className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
                        <p className="flex items-center gap-2 text-sm font-semibold">
                          <span className="grid size-7 place-items-center rounded-lg bg-coach/10 text-coach">
                            <UserRound className="size-4" />
                          </span>
                          Passenger {index + 1}
                          <span className="font-mono text-coach">· Seat {key}</span>
                        </p>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <AuthField
                            id={`counter-name-${key}`}
                            label="Full name"
                            autoComplete={index === 0 ? "name" : "off"}
                            value={values.passengerName}
                            onChange={(event) =>
                              updatePassenger(key, "passengerName", event.target.value)
                            }
                            error={errors[key]?.passengerName}
                          />
                          <AuthField
                            id={`counter-phone-${key}`}
                            label="Mobile number"
                            type="tel"
                            inputMode="tel"
                            autoComplete="off"
                            placeholder="01712345678"
                            value={values.passengerPhone}
                            onChange={(event) =>
                              updatePassenger(key, "passengerPhone", event.target.value)
                            }
                            error={errors[key]?.passengerPhone}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ol>

                <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
                  <h2 className="font-signage text-lg font-semibold">Contact details</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Optional, but useful for delay notices and refunds. The first passenger&apos;s
                    phone is used if this is left empty.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <AuthField
                      id="counter-contact-phone"
                      label="Contact phone"
                      type="tel"
                      inputMode="tel"
                      value={contactPhone}
                      onChange={(event) => setContactPhone(event.target.value)}
                      error={contactErrors.contactPhone}
                      hint="Optional"
                    />
                    <AuthField
                      id="counter-contact-email"
                      label="Contact email"
                      type="email"
                      value={contactEmail}
                      onChange={(event) => setContactEmail(event.target.value)}
                      error={contactErrors.contactEmail}
                      hint="Optional"
                    />
                  </div>
                </div>

                <SubmitButton pending={submitting} pendingLabel="Recording the counter sale…">
                  {total !== null
                    ? `Collect ${formatTaka(total)} and issue the ticket`
                    : "Collect cash and issue the ticket"}
                </SubmitButton>
              </div>

              <SaleSummary
                trip={trip}
                fromStop={fromStop}
                toStop={toStop}
                selected={selected}
                activeClass={effectiveClass}
                fare={fare}
                subtotal={subtotal}
                servicePerSeat={servicePerSeat}
                serviceTotal={serviceTotal}
                total={total}
                faresAreFullRoute={faresAreFullRoute}
                atLimit={atLimit}
                maxSeats={maxSeats}
                tripClosed={tripClosed}
              />
            </form>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <div className="flex min-w-0 flex-col gap-5">
                <FormAlert message={formError} />

                {loadingSeats ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-card px-5 py-16 text-sm text-muted-foreground">
                    <Spinner className="size-4" /> Loading counter seats…
                  </div>
                ) : seatError ? (
                  <div className="rounded-xl border border-signal/25 bg-signal/5 p-5">
                    <p className="font-semibold text-signal">The seat map did not load</p>
                    <p className="mt-1 text-sm text-muted-foreground">{seatError}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={refreshSeats}
                    >
                      <RefreshCw /> Try again
                    </Button>
                  </div>
                ) : !coaches.length ? (
                  <p className="rounded-xl border border-dashed border-input bg-card px-5 py-12 text-center text-sm text-muted-foreground">
                    There are no counter seats on this segment. An administrator sets the offline
                    quota when scheduling the trip.
                  </p>
                ) : (
                  <>
                    {lostSeats > 0 ? (
                      <p className="rounded-lg border border-mustard/50 bg-mustard/15 px-3.5 py-2.5 text-sm">
                        {lostSeats === 1
                          ? "A seat you picked was"
                          : `${lostSeats} seats you picked were`}{" "}
                        taken by another passenger. Choose again.
                      </p>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="counter-class" className="text-sm font-medium">
                          Class
                        </label>
                        <NativeSelect
                          id="counter-class"
                          value={effectiveClass ?? ""}
                          onChange={(event) => chooseClass(event.target.value as SeatClass)}
                          className="w-full [&>select]:h-10"
                        >
                          {classes.map((code) => {
                            const free = coaches
                              .filter((coach) => coach.class === code)
                              .reduce(
                                (sum, coach) =>
                                  sum +
                                  coach.seats.filter((seat) => seat.status === "AVAILABLE")
                                    .length,
                                0
                              )
                            return (
                              <NativeSelectOption key={code} value={code}>
                                {seatClassName(code)} · {free} free
                                {fares[code] !== undefined
                                  ? ` · ${formatTaka(fares[code] as number)}`
                                  : ""}
                              </NativeSelectOption>
                            )
                          })}
                        </NativeSelect>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="counter-coach" className="text-sm font-medium">
                          Coach
                        </label>
                        <NativeSelect
                          id="counter-coach"
                          value={activeCoach?.coachCode ?? ""}
                          onChange={(event) => setCoachCode(event.target.value)}
                          className="w-full [&>select]:h-10"
                          disabled={classCoaches.length < 2}
                        >
                          {classCoaches.map((coach) => {
                            const free = coach.seats.filter(
                              (seat) => seat.status === "AVAILABLE"
                            ).length
                            return (
                              <NativeSelectOption key={coach.coachCode} value={coach.coachCode}>
                                {coach.coachCode} · {free} free
                              </NativeSelectOption>
                            )
                          })}
                        </NativeSelect>
                      </div>
                    </div>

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
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={refreshSeats}
                            disabled={loadingSeats}
                          >
                            <RefreshCw className={cn(loadingSeats && "animate-spin")} />
                            Refresh seats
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
                            You have picked the most seats one booking allows ({maxSeats}).
                          </p>
                        ) : null}
                      </section>
                    ) : null}
                  </>
                )}
              </div>

              <SaleSummary
                trip={trip}
                fromStop={fromStop}
                toStop={toStop}
                selected={selected}
                activeClass={effectiveClass}
                fare={fare}
                subtotal={subtotal}
                servicePerSeat={servicePerSeat}
                serviceTotal={serviceTotal}
                total={total}
                faresAreFullRoute={faresAreFullRoute}
                atLimit={atLimit}
                maxSeats={maxSeats}
                tripClosed={tripClosed}
                onContinue={goToPassengers}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

function SaleSummary({
  trip,
  fromStop,
  toStop,
  selected,
  activeClass,
  fare,
  subtotal,
  servicePerSeat,
  serviceTotal,
  total,
  faresAreFullRoute,
  atLimit,
  maxSeats,
  tripClosed,
  onContinue,
}: {
  trip: TripDetail | null
  fromStop: TripStop | undefined
  toStop: TripStop | undefined
  selected: PickedSeat[]
  activeClass: SeatClass | undefined
  fare: number | undefined
  subtotal: number | null
  servicePerSeat: number
  serviceTotal: number
  total: number | null
  faresAreFullRoute: boolean
  atLimit: boolean
  maxSeats: number
  tripClosed: boolean
  onContinue?: () => void
}) {
  return (
    <aside
      aria-label="Counter sale summary"
      className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 lg:sticky lg:top-24"
    >
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Counter sale
        </p>
        <p className="font-signage text-lg font-semibold">{trip?.train.name ?? "Choose a trip"}</p>
        <p className="text-sm text-muted-foreground">
          {trip ? `${trip.train.number} · ${formatDateLong(trip.date)}` : "—"}
        </p>
      </div>

      {fromStop && toStop ? (
        <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <span className="font-medium">{fromStop.station?.code}</span>{" "}
          {formatClock(fromStop.departureOffsetMin)} →{" "}
          <span className="font-medium">{toStop.station?.code}</span>{" "}
          {formatClock(toStop.arrivalOffsetMin)}
        </p>
      ) : null}

      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Class
        </p>
        <p className="font-signage text-lg font-semibold">
          {activeClass ? seatClassName(activeClass) : "—"}
        </p>
        <p className="text-sm text-muted-foreground">
          {fare !== undefined ? `${formatTaka(fare)} per seat` : "Fare shown after the sale"}
        </p>
        {faresAreFullRoute ? (
          <p className="mt-1 text-xs text-mustard">
            The API could not quote this segment, so this is the whole-route fare. The receipt is
            final.
          </p>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Seats ({selected.length} of {maxSeats})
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
          <p className="mt-1 text-sm text-muted-foreground">Pick seats on the coach map.</p>
        )}
        {atLimit ? (
          <p className="mt-1 text-xs text-muted-foreground">
            That is the maximum for one booking.
          </p>
        ) : null}
      </div>

      <dl className="flex flex-col gap-1.5 border-t border-border/70 pt-3 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Fare</dt>
          <dd className="tabular-nums">{subtotal !== null ? formatTaka(subtotal) : "—"}</dd>
        </div>
        {servicePerSeat ? (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Service charge</dt>
            <dd className="tabular-nums">{formatTaka(serviceTotal)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-2 pt-1 text-base font-semibold">
          <dt>Cash to collect</dt>
          <dd className="font-signage tabular-nums">
            {total !== null ? formatTaka(total) : "—"}
          </dd>
        </div>
      </dl>

      {onContinue ? (
        <Button
          type="button"
          size="lg"
          className="h-11"
          onClick={onContinue}
          disabled={!selected.length || tripClosed}
        >
          Continue to passenger details
        </Button>
      ) : null}

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Timer className="mt-0.5 size-3.5 shrink-0" />
        The booking is confirmed and the QR ticket issued as soon as the counter sale is recorded.
      </p>
    </aside>
  )
}

function SaleReceipt({
  booking,
  trip,
  fromStop,
  toStop,
  onNewSale,
}: {
  booking: BookingDetail
  trip: TripDetail | null
  fromStop: TripStop | undefined
  toStop: TripStop | undefined
  onNewSale: () => void
}) {
  return (
    <div className="rounded-xl border border-coach/30 bg-coach/5 p-5 sm:p-6">
      <p className="flex items-center gap-2 font-signage text-xl font-semibold text-coach">
        <CircleCheckBig className="size-6" /> Counter sale recorded
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        The seats are confirmed and the cash payment is on the booking. Hand the passenger their
        PNR or e-ticket.
      </p>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">PNR</p>
          <p className="font-mono text-2xl font-bold tracking-wider">{booking.pnr}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Cash collected
          </p>
          <p className="font-signage text-2xl font-bold tabular-nums">
            {formatTaka(booking.totalAmount)}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <ReceiptRow
          label="Train"
          value={booking.train ? `${booking.train.name} (${booking.train.number})` : "—"}
        />
        <ReceiptRow label="Date" value={formatDateLong(booking.date)} />
        <ReceiptRow
          label="Journey"
          value={`${fromStop?.station?.name ?? "—"} → ${toStop?.station?.name ?? "—"}`}
        />
        <ReceiptRow label="Route" value={booking.route?.name ?? trip?.route.name ?? "—"} />
        <ReceiptRow
          label="Fare"
          value={`${formatTaka(booking.farePerSeat)} × ${booking.seats.length}`}
        />
        <ReceiptRow label="Service charge" value={formatTaka(booking.serviceCharge)} />
      </dl>

      <ul className="mt-5 divide-y divide-border/70 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        {booking.seats.map((seat) => (
          <li
            key={`${seat.coachCode}-${seat.seatNo}`}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-medium">{seat.passengerName}</p>
              <p className="text-xs text-muted-foreground">{seat.passengerPhone}</p>
            </div>
            <div className="text-right">
              <p className="font-mono font-semibold">
                {seat.coachCode}-{seat.seatNo}
              </p>
              <p className="text-xs text-muted-foreground">{seatClassName(seat.class)}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button type="button" onClick={onNewSale}>
          New counter sale
        </Button>
        <Link
          href={operatorManifestHref(booking.tripId)}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Open the trip manifest
        </Link>
      </div>
    </div>
  )
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-border/60 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}
