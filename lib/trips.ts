import type { SeatClass } from "@/lib/data/classes"
import type { TripStatus } from "@/lib/dashboard"
import type { Coach } from "@/lib/network"

/** Shapes returned by the public stations, search and trip endpoints (railway-server). */

export type PublicStation = {
  id: string
  name: string
  nameBn: string
  code: string
  city: string
  location?: { lat: number | null; lng: number | null } | null
}

/** The fields a station picker needs. Works for both API and demo station lists. */
export type StationOption = Pick<PublicStation, "code" | "name" | "nameBn" | "city">

export type TripClassFare = {
  code: SeatClass
  name: string
  fare: number
  /** Search results always send it; trip details only quote the fare. */
  seatsLeft?: number
}

export type SearchTrip = {
  id: string
  date: string
  status: TripStatus
  delayMinutes: number
  offlineQuota: number
  train: { id: string; name: string; nameBn: string; number: string }
  route: { id: string; name: string; nameBn: string }
  from: {
    idx: number
    station: PublicStation
    departureOffsetMin: number
    departureTime: string
    distanceKm: number
  }
  to: {
    idx: number
    station: PublicStation
    arrivalOffsetMin: number
    arrivalTime: string
    distanceKm: number
  }
  durationMin: number
  distanceKm: number
  classes: TripClassFare[]
}

export type SearchRules = {
  maxSeatsPerBooking: number
  holdMinutes: number
}

export type TripSearchResponse = {
  trips: SearchTrip[]
  query: {
    from: PublicStation
    to: PublicStation
    date: string
    class: SeatClass | null
    /** Missing when no route connects the two stations. */
    window?: { from: string; to: string }
  }
  rules?: SearchRules
}

export type TripStop = {
  idx: number
  station: PublicStation | null
  stationId?: string
  arrivalOffsetMin: number
  departureOffsetMin: number
  distanceKm: number
}

export type TripDetail = {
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
    coaches: Coach[]
    totalSeats: number
  }
  route: { id: string; name: string; nameBn: string; stops: TripStop[] }
  classes: TripClassFare[]
}

export type BookingRules = {
  advanceBookingDays: number
  maxSeatsPerBooking: number
  holdMinutes: number
  serviceCharge?: number
}

export type TripDetailResponse = { trip: TripDetail; rules: BookingRules }

/** Statuses in which a customer may still book a seat. */
export const BOOKABLE_TRIP_STATUSES: TripStatus[] = ["SCHEDULED", "ON_TIME", "DELAYED"]

export function isBookable(status: TripStatus) {
  return BOOKABLE_TRIP_STATUSES.includes(status)
}

/** Cheapest seat on the trip, across the classes the train carries. */
export function lowestFare(trip: { classes: TripClassFare[] }) {
  return trip.classes.reduce<number | null>(
    (lowest, entry) => (lowest === null || entry.fare < lowest ? entry.fare : lowest),
    null
  )
}

/** 135 -> "2h 15m"; 40 -> "40m". */
export function formatDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (!hours) return `${minutes}m`
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}
