import { z } from "zod"

import type { SeatClass } from "@/lib/data/classes"
import type { BookingStatus, TripStatus } from "@/lib/dashboard"
import type { PublicStation } from "@/lib/trips"
import { phoneRules } from "@/lib/validators"

/**
 * Shapes for seat maps and bookings (railway-server seatService.seatMap and
 * bookingService.bookingDetails). Keep the two in step when a response changes.
 */

export type SeatStatus = "AVAILABLE" | "HELD" | "BOOKED"

export type SeatMapSeat = {
  seatNo: string
  row: number
  column: number
  status: SeatStatus
}

export type SeatMapCoach = {
  coachCode: string
  class: SeatClass
  seats: SeatMapSeat[]
}

/** GET /api/trips/:id/seats?from=DHK&to=CTG */
export type SeatMapResponse = {
  trip: { id: string; date: string; status: TripStatus; delayMinutes: number }
  train: { id: string; name: string; number: string }
  route: { id: string; name: string }
  seatMap: {
    tripId: string
    from: { idx: number; stationId: string; departureOffsetMin: number }
    to: { idx: number; stationId: string; arrivalOffsetMin: number }
    coaches: SeatMapCoach[]
  }
  rules: {
    maxSeatsPerBooking: number
    holdMinutes: number
    advanceBookingDays: number
  }
}

/** A seat the customer has picked, before it is held. */
export type PickedSeat = { coachCode: string; seatNo: string; class: SeatClass }

export function seatKey(seat: { coachCode: string; seatNo: string }) {
  return `${seat.coachCode}-${seat.seatNo}`
}

export const passengerSchema = z.object({
  passengerName: z
    .string()
    .trim()
    .min(2, "Enter the passenger's name.")
    .max(80, "Use 80 characters or fewer."),
  passengerPhone: phoneRules,
})

export type PassengerInput = z.input<typeof passengerSchema>

export type BookingSeat = {
  coachCode: string
  seatNo: string
  class: SeatClass
  passengerName: string
  passengerPhone: string
  qrToken: string | null
  used: boolean
  usedAt: string | null
}

type BookingStop = {
  idx: number
  station: PublicStation | null
  departureOffsetMin?: number
  departureTime?: string
  arrivalOffsetMin?: number
  arrivalTime?: string
}

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED"

export type PaymentInfo = {
  id: string
  provider: string
  transactionId: string
  amount: number
  status: PaymentStatus
  failureReason: string | null
}

/** GET /api/bookings/:pnr and the `booking` of POST /api/bookings. */
export type BookingDetail = {
  id: string
  pnr: string
  tripId: string
  date: string
  fromIdx: number
  toIdx: number
  seats: BookingSeat[]
  farePerSeat: number
  /** Service charge for the whole booking, not per seat. */
  serviceCharge: number
  totalAmount: number
  currency: string
  status: BookingStatus
  channel: "ONLINE" | "COUNTER"
  contactEmail: string | null
  contactPhone: string | null
  holdExpiresAt: string | null
  cancelledAt: string | null
  cancelReason: string | null
  refundAmount: number
  refundedAt: string | null
  createdAt: string
  trip: {
    id: string
    date: string
    status: TripStatus
    delayMinutes: number
  } | null
  train: { id: string; name: string; number: string } | null
  route: { id: string; name: string; stops: BookingStop[] } | null
  from: {
    stationId: string
    idx: number
    departureOffsetMin: number
    departureTime: string
  } | null
  to: {
    stationId: string
    idx: number
    arrivalOffsetMin: number
    arrivalTime: string
  } | null
  hoursUntilDeparture: number | null
  payment: PaymentInfo | null
}

export type CreateBookingResponse = {
  booking: BookingDetail
  holdMinutes: number
  holdExpiresAt: string
}

/** POST /api/bookings/:id/pay: where to send the browser to finish payment. */
export type StartPaymentResponse = {
  bookingId: string
  pnr: string
  provider: string
  transactionId: string
  checkoutUrl: string
  expiresAt: string | null
}

/** True while a PENDING booking still owns its seats. */
export function holdIsActive(
  booking: Pick<BookingDetail, "status" | "holdExpiresAt">,
  now = Date.now()
) {
  return (
    booking.status === "PENDING" &&
    !!booking.holdExpiresAt &&
    new Date(booking.holdExpiresAt).getTime() > now
  )
}

export function bookingHref(pnr: string) {
  return `/dashboard/customer/bookings/${encodeURIComponent(pnr)}`
}

/** The checkout screen is a child of the booking, so a page refresh keeps the PNR. */
export function checkoutHref(pnr: string) {
  return `${bookingHref(pnr)}/checkout`
}

/** The downloadable e-ticket, generated on the server from the booking. */
export function ticketPdfHref(pnr: string) {
  return `${bookingHref(pnr)}/ticket`
}

/** The seat map for the same trip and segment, so an expired hold can be picked again. */
export function retrySeatsHref(booking: BookingDetail) {
  const fromStation = booking.route?.stops[0]?.station ?? null
  const toStation = booking.route?.stops[1]?.station ?? null
  if (!fromStation || !toStation) return null

  const search = new URLSearchParams({
    from: fromStation.code,
    to: toStation.code,
  })
  const seatClass = booking.seats[0]?.class
  if (seatClass) search.set("class", seatClass)
  return `/trips/${booking.tripId}/seats?${search.toString()}`
}
