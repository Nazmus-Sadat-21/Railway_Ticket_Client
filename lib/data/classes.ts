/**
 * Bangladesh Railway seat classes, by their ticket codes.
 * Fares are demo values for Dhaka (Kamalapur) to Chattogram; admins set real fares in Module 11.
 */
export const SEAT_CLASSES = [
  "SHOVAN",
  "S_CHAIR",
  "F_SEAT",
  "F_BERTH",
  "SNIGDHA",
  "AC_S",
  "AC_B",
] as const

export type SeatClass = (typeof SEAT_CLASSES)[number]

export type SeatClassInfo = {
  code: SeatClass
  name: string
  nameBn: string
  airConditioned: boolean
  sleeper: boolean
  description: string
  demoFare: number
}

export const seatClasses: SeatClassInfo[] = [
  {
    code: "SHOVAN",
    name: "Shovan",
    nameBn: "শোভন",
    airConditioned: false,
    sleeper: false,
    description: "Fixed padded seats in rows of five. The lowest fare on the train.",
    demoFare: 340,
  },
  {
    code: "S_CHAIR",
    name: "Shovan Chair",
    nameBn: "শোভন চেয়ার",
    airConditioned: false,
    sleeper: false,
    description: "Reclining chairs with fans. Most passengers on intercity trains travel in this class.",
    demoFare: 405,
  },
  {
    code: "F_SEAT",
    name: "First Seat",
    nameBn: "প্রথম সিট",
    airConditioned: false,
    sleeper: false,
    description: "Wider seats in compartments of six, with more leg room than Shovan Chair.",
    demoFare: 620,
  },
  {
    code: "F_BERTH",
    name: "First Berth",
    nameBn: "প্রথম বার্থ",
    airConditioned: false,
    sleeper: true,
    description: "Non-AC sleeper berths in closed cabins, on overnight trains.",
    demoFare: 930,
  },
  {
    code: "SNIGDHA",
    name: "Snigdha",
    nameBn: "স্নিগ্ধা",
    airConditioned: true,
    sleeper: false,
    description: "Air-conditioned open coach with reclining chairs and a charging point.",
    demoFare: 777,
  },
  {
    code: "AC_S",
    name: "AC Seat",
    nameBn: "এসি সিট",
    airConditioned: true,
    sleeper: false,
    description: "Air-conditioned cabins of six seats. Quieter than the open coaches.",
    demoFare: 932,
  },
  {
    code: "AC_B",
    name: "AC Berth",
    nameBn: "এসি বার্থ",
    airConditioned: true,
    sleeper: true,
    description: "Air-conditioned sleeper cabins with bedding, for overnight journeys.",
    demoFare: 1398,
  },
]

export function seatClassName(code: string) {
  return seatClasses.find((c) => c.code === code)?.name ?? code
}
