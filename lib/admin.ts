import type { ApiUser } from "@/lib/api"
import type { BookingStatus } from "@/lib/dashboard"
import type { SeatClass } from "@/lib/data/classes"
import type { Pagination } from "@/lib/network"
import { DHAKA_TZ } from "@/lib/time"

export type { BookingStatus } from "@/lib/dashboard"

/**
 * Shapes returned by the admin endpoints in
 * railway-server/src/controllers/admin.controller.js and dashboard.controller.js.
 * Keep the two files in step when a response changes.
 */

/** GET /api/admin/users */
export type AdminUsersResponse = Pagination & { users: ApiUser[] }

export type AdminBookingSeat = {
  coachCode: string
  seatNo: string
  class: SeatClass
  passengerName: string
  passengerPhone: string
  qrToken: string | null
  used: boolean
  usedAt: string | null
}

/** Booking.toPublic() from railway-server/src/models/Booking.js. */
export type AdminBookingPublic = {
  id: string
  pnr: string
  userId: string
  tripId: string
  trainId: string
  routeId: string
  date: string
  fromStationId: string
  toStationId: string
  fromIdx: number
  toIdx: number
  seats: AdminBookingSeat[]
  farePerSeat: number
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
  updatedAt: string
}

/** What GET /api/admin/bookings adds from its populated references. */
export type AdminBooking = AdminBookingPublic & {
  user: { id: string; username: string; email: string; phone: string } | null
  train: { id: string; name: string; number: string } | null
  route: { id: string; name: string } | null
  from: { id: string; name: string; code: string } | null
  to: { id: string; name: string; code: string } | null
}

/** GET /api/admin/bookings?status=&q=&date=&page=&limit= */
export type AdminBookingsResponse = Pagination & { bookings: AdminBooking[] }

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED"

export type AdminPayment = {
  id: string
  bookingId: string
  provider: string
  transactionId: string
  amount: number
  currency: string
  status: PaymentStatus
  refundAmount: number
  refundedAt: string | null
  failureReason: string | null
  createdAt: string
  pnr: string | null
  user: { id: string; username: string; email: string } | null
}

/** GET /api/admin/payments?status=&page=&limit= */
export type AdminPaymentsResponse = Pagination & { payments: AdminPayment[] }

export type FareRule = {
  class: SeatClass
  baseFare: number
  perKmFare: number
}

export type RefundTier = {
  minHoursBeforeDeparture: number
  refundPercent: number
}

export type AdminBookingRules = {
  fareTable: FareRule[]
  refundTiers: RefundTier[]
  holdMinutes: number
  advanceBookingDays: number
  maxSeatsPerBooking: number
  serviceCharge: number
  offlineQuotaPercent: number
  updatedAt: string
}

/** GET /api/admin/rules */
export type AdminRulesResponse = { rules: AdminBookingRules }

/** POST /api/admin/bookings/:id/refund */
export type AdminRefundResponse = {
  booking: AdminBookingPublic
  refundedAmount: number
  refundId: string | null
}

export const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "REFUNDED",
  "EXPIRED",
]

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
]

export const bookingStatusLabel: Record<BookingStatus, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  EXPIRED: "Expired",
}

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
}

export const paymentProviderLabel: Record<string, string> = {
  mock: "Mock gateway",
  stripe: "Stripe",
  sslcommerz: "SSLCommerz",
  cash: "Counter cash",
  bkash: "bKash",
  nagad: "Nagad",
}

/** "6 Dec 2026, 14:05" in Dhaka time, for payment and account timestamps. */
export function formatAdminDateTime(value: string | null) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value))
}

/** "6 Dec 2026" from an ISO date or a full timestamp. */
export function formatAdminDate(value: string | null) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T12:00:00+06:00`))
}
