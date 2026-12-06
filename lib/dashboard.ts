import type { Role } from "@/lib/roles"

/**
 * Shapes returned by the dashboard endpoints in railway-server/src/controllers/dashboard.controller.js.
 * Keep the two files in step when a response changes.
 */

export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "REFUNDED" | "EXPIRED"

export type TripStatus = "SCHEDULED" | "ON_TIME" | "DELAYED" | "DEPARTED" | "ARRIVED" | "CANCELLED"

export type SeatSummary = {
  coachCode: string
  seatNo: string
  class: string
  passengerName: string
  used: boolean
}

export type StationRef = {
  name: string
  code: string
  city?: string
}

export type BookingSummary = {
  id: string
  pnr: string
  date: string
  status: BookingStatus
  channel: "ONLINE" | "COUNTER"
  totalAmount: number
  currency: string
  seatCount: number
  seats: SeatSummary[]
  train: { name: string; number: string } | null
  route: { name: string } | null
  from: StationRef | null
  to: StationRef | null
  createdAt: string
}

export type CustomerDashboard = {
  stats: {
    totalBookings: number
    pending: number
    upcoming: number
    completed: number
    cancelled: number
    refunded: number
    expired: number
    grossSpent: number
    refundedAmount: number
    netSpent: number
  }
  nextTrip: BookingSummary | null
  recentBookings: BookingSummary[]
}

export type OperatorTrip = {
  id: string
  date: string
  status: TripStatus
  delayMinutes: number
  train: { name: string; number: string } | null
  route?: { name: string } | null
}

export type OperatorDashboard = {
  station: { id: string; name: string; nameBn: string; code: string; city: string } | null
  date: string
  stats: {
    tripsToday: number
    tripsDeparted: number
    bookingsToday: number
    passengersToday: number
    checkedIn: number
    noShows: number
    revenueToday: number
    capacity: number
    occupancyPercent: number
  }
  tripsToday: OperatorTrip[]
  upcomingTrips: OperatorTrip[]
}

export type AdminDashboard = {
  users: {
    total: number
    customers: number
    operators: number
    admins: number
    suspended: number
  }
  bookings: {
    total: number
    pending: number
    confirmed: number
    cancelled: number
    refunded: number
    expired: number
  }
  revenue: { gross: number; refunded: number; net: number; today: number }
  trips: { today: number; cancelledToday: number; delayedToday: number }
  occupancy: { capacity: number; seatsSold: number; percent: number }
  rates: { cancellationRate: number; refundRate: number }
  revenueByDay: { date: string; revenue: number; refunds: number; payments: number }[]
  popularRoutes: {
    routeId: string | null
    name: string | null
    nameBn: string | null
    bookings: number
    seats: number
    revenue: number
  }[]
}

/** GET /api/bookings/me */
export type MyBookings = {
  bookings: (BookingSummary & {
    tripId?: string
    train: { id: string; name: string; number: string } | null
    route: { id: string; name: string } | null
    from: (StationRef & { id: string }) | null
    to: (StationRef & { id: string }) | null
  })[]
}

/** GET /api/me */
export type MeResponse = {
  user: {
    id: string
    username: string
    email: string
    phone: string
    image: string | null
    role: Role
    stationId: string | null
    isActive: boolean
    createdAt: string
  }
}
