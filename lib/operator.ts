import type { SeatMapResponse } from "@/lib/booking"
import type { TripStatus } from "@/lib/dashboard"
import type { SeatClass } from "@/lib/data/classes"

/**
 * Shapes returned by the operator endpoints in
 * railway-server/src/controllers/operator.controller.js.
 * Keep the two files in step when a response changes.
 */

export type OperatorTrip = {
  id: string
  date: string
  status: TripStatus
  delayMinutes: number
  offlineQuota: number
  train: {
    id: string
    name: string
    nameBn: string
    number: string
    totalSeats: number | null
  } | null
  route: { id: string; name: string } | null
  bookings: number
  seatsSold: number
  checkedIn: number
}

/** GET /api/operator/trips?scope=today|upcoming|past|all&date= */
export type OperatorTripsResponse = {
  trips: OperatorTrip[]
  stationId: string
}

export type ManifestPassenger = {
  bookingId: string
  pnr: string
  channel: "ONLINE" | "COUNTER"
  coachCode: string
  seatNo: string
  class: SeatClass
  passengerName: string
  passengerPhone: string
  used: boolean
  usedAt: string | null
  contactEmail: string | null
  contactPhone: string | null
  from: { name: string; code: string } | null
  to: { name: string; code: string } | null
}

/** GET /api/operator/trips/:id/manifest */
export type OperatorManifest = {
  trip: {
    id: string
    date: string
    status: TripStatus
    delayMinutes: number
    train: { name: string; number: string } | null
  }
  passengers: ManifestPassenger[]
  counts: { seats: number; checkedIn: number; pending: number }
}

/** GET /api/operator/trips/:id/seats?from=&to= — the counter quota map. */
export type CounterSeatMapResponse = {
  trip: { id: string; date: string; status: TripStatus; delayMinutes: number }
  train: { id: string; name: string; number: string }
  route: { id: string; name: string }
  seatMap: SeatMapResponse["seatMap"]
}

/** POST /api/operator/tickets/validate */
export type CheckedInTicket = {
  bookingId: string
  pnr: string
  date: string
  status: string
  passengerName: string
  passengerPhone: string
  coachCode: string
  seatNo: string
  class: SeatClass
  usedAt: string
  train: { name: string; number: string } | null
  route: { name: string } | null
  from: { name: string; code: string } | null
  to: { name: string; code: string } | null
}

export type TicketCheckResponse = { ticket: CheckedInTicket }

/**
 * The status changes the operator API accepts, mirroring TRANSITIONS in
 * operator.controller.js. The current status is always allowed, so it is
 * included in every list.
 */
export const OPERATOR_STATUS_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
  SCHEDULED: ["SCHEDULED", "ON_TIME", "DELAYED", "DEPARTED"],
  ON_TIME: ["ON_TIME", "DELAYED", "DEPARTED"],
  DELAYED: ["DELAYED", "ON_TIME", "DEPARTED"],
  DEPARTED: ["DEPARTED", "ARRIVED"],
  ARRIVED: ["ARRIVED"],
  CANCELLED: [],
}

export function operatorStatusOptions(status: TripStatus) {
  return Array.from(new Set([status, ...OPERATOR_STATUS_TRANSITIONS[status]]))
}

export function operatorManifestHref(tripId: string) {
  return `/dashboard/operator/trips/${encodeURIComponent(tripId)}`
}

export function counterSaleHref(tripId?: string) {
  const base = "/dashboard/operator/counter-sales"
  return tripId ? `${base}?trip=${encodeURIComponent(tripId)}` : base
}
