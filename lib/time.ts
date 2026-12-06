/** Dates and times on this site follow Bangladesh time, wherever the visitor is. */
export const DHAKA_TZ = "Asia/Dhaka"

/** Minutes after midnight in Dhaka. */
export function dhakaMinutesNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return get("hour") * 60 + get("minute")
}

/** Today's date in Dhaka as yyyy-MM-dd. */
export function dhakaTodayIso(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

/**
 * "Sun, 6 Dec 2026" from an ISO date such as 2026-12-06.
 * Noon in Dhaka keeps the calendar day stable whatever the reader's time zone.
 */
export function formatDateLong(iso: string) {
  if (!iso) return ""
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00+06:00`))
}

/** "6 Dec" from an ISO date. */
export function formatDateShort(iso: string) {
  if (!iso) return ""
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "numeric",
    month: "short",
  }).format(new Date(`${iso}T12:00:00+06:00`))
}

/** Adds days to an ISO date (yyyy-MM-dd) without time-zone drift. */
export function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
