import type { SeatClass } from "@/lib/data/classes"
import type { TripStatus } from "@/lib/dashboard"

/** Shapes returned by the admin network endpoints (railway-server). */

export type AdminStation = {
  id: string
  name: string
  nameBn: string
  code: string
  city: string
  location?: { lat: number | null; lng: number | null } | null
  isActive: boolean
}

export type Coach = {
  code: string
  class: SeatClass
  seatCount: number
  layout: { rows: number; columns: number }
}

export type AdminTrain = {
  id: string
  name: string
  nameBn: string
  number: string
  coaches: Coach[]
  totalSeats: number
  isActive: boolean
}

export type RouteStop = {
  stationId: string
  station: { id: string; name: string; code: string; city: string } | null
  order: number
  arrivalOffsetMin: number
  departureOffsetMin: number
  distanceKm: number
}

export type AdminRoute = {
  id: string
  name: string
  nameBn: string
  stops: RouteStop[]
  isActive: boolean
}

export type AdminTrip = {
  id: string
  date: string
  status: TripStatus
  delayMinutes: number
  offlineQuota: number
  train: { id: string; name: string; nameBn: string; number: string; totalSeats: number | null } | null
  route: { id: string; name: string; nameBn: string } | null
  station: { id: string; name: string; code: string } | null
  bookings: number
  seatsSold: number
  createdAt: string
}

export type Pagination = {
  total: number
  page: number
  limit: number
  pages: number
}

export type AdminTripsResponse = Pagination & { trips: AdminTrip[] }

export const TRIP_STATUSES: TripStatus[] = [
  "SCHEDULED",
  "ON_TIME",
  "DELAYED",
  "DEPARTED",
  "ARRIVED",
  "CANCELLED",
]

export const tripStatusLabel: Record<TripStatus, string> = {
  SCHEDULED: "Scheduled",
  ON_TIME: "On time",
  DELAYED: "Delayed",
  DEPARTED: "Departed",
  ARRIVED: "Arrived",
  CANCELLED: "Cancelled",
}

/** 75 -> "1h 15m", 40 -> "40m". */
export function formatMinutes(total: number) {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (!hours) return `${minutes}m`
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}
