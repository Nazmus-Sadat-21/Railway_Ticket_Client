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
