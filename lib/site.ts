/** Brand and booking defaults. Booking rules become admin settings in Module 11. */
export const site = {
  name: "Rail Jatri",
  nameBn: "রেল যাত্রী",
  tagline: "Train tickets across Bangladesh",
  description:
    "Search intercity trains across Bangladesh, choose your seat on the coach map, pay with bKash, Nagad or card, and travel with a QR e-ticket.",
  supportEmail: "support@example.com",
  supportPhone: "+880 1700-000000",
  rules: {
    advanceBookingDays: 10,
    maxSeatsPerBooking: 4,
    holdMinutes: 10,
  },
} as const

export const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
})

export function formatTaka(amount: number) {
  return currency.format(amount)
}

/** "06:20" from minutes after midnight. */
export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}
