"use client"

import { addDays, differenceInCalendarDays, format } from "date-fns"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRightLeft, CalendarDays, ChevronDown, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState } from "react"

import { StationField } from "@/components/home/station-field"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { seatClasses } from "@/lib/data/classes"
import { site } from "@/lib/site"
import type { StationOption } from "@/lib/trips"
import { cn } from "@/lib/utils"

function parseIsoDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function relativeDay(date: Date, today: Date) {
  const diff = differenceInCalendarDays(date, today)
  if (diff === 0) return "Today"
  if (diff === 1) return "Tomorrow"
  return `In ${diff} days`
}

export function TicketSearch({
  todayIso,
  stations,
  className,
}: {
  todayIso: string
  stations: StationOption[]
  className?: string
}) {
  const router = useRouter()
  const ids = useId()
  const today = parseIsoDate(todayIso)
  const lastDay = addDays(today, site.rules.advanceBookingDays - 1)

  const [from, setFrom] = useState<StationOption | null>(
    stations.find((station) => station.code === "DHK") ?? stations[0] ?? null
  )
  const [to, setTo] = useState<StationOption | null>(null)
  const [date, setDate] = useState<Date>(today)
  const [seatClass, setSeatClass] = useState("")
  const [dateOpen, setDateOpen] = useState(false)
  const [swaps, setSwaps] = useState(0)
  const [error, setError] = useState<string | null>(null)

  function swap() {
    setFrom(to)
    setTo(from)
    setSwaps((n) => n + 1)
    setError(null)
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!from || !to) {
      setError(!from ? "Choose the station you are leaving from." : "Choose where you are going.")
      return
    }
    if (from.code === to.code) {
      setError("The two stations are the same. Pick a different destination.")
      return
    }
    setError(null)
    const params = new URLSearchParams({
      from: from.code,
      to: to.code,
      date: format(date, "yyyy-MM-dd"),
    })
    if (seatClass) params.set("class", seatClass)
    router.push(`/search?${params.toString()}`)
  }

  // A short slide shows which way the stations moved after a swap.
  const swapMotion = {
    initial: swaps ? { opacity: 0, y: 10 } : false,
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.28, ease: "easeOut" },
  } as const

  return (
    <div className={cn("drop-shadow-[0_24px_40px_rgb(4_30_18/0.35)]", className)}>
      <form
        onSubmit={submit}
        noValidate
        aria-label="Search trains"
        className="ticket-cut grid overflow-hidden rounded-[1.25rem] bg-card text-card-foreground lg:grid-cols-[1fr_13rem]"
      >
        <div className="flex flex-col">
          <div aria-hidden className="livery-stripe h-2.5 w-full" />

          <div className="grid divide-y divide-border md:grid-cols-[1fr_1fr] md:divide-y-0 lg:grid-cols-[1.25fr_1.25fr_1fr_1fr]">
            {/* From / To with the swap button sitting on their shared edge */}
            <div className="relative grid divide-y divide-border md:col-span-2 md:grid-cols-2 md:divide-x md:divide-y-0">
              <motion.div key={`from-${swaps}`} {...swapMotion}>
                <StationField
                  id={`${ids}-from`}
                  label="From"
                  stations={stations}
                  value={from}
                  onChange={(s) => {
                    setFrom(s)
                    setError(null)
                  }}
                  invalid={!!error && !from}
                />
              </motion.div>
              <motion.div key={`to-${swaps}`} {...swapMotion}>
                <StationField
                  id={`${ids}-to`}
                  label="To"
                  stations={stations}
                  value={to}
                  onChange={(s) => {
                    setTo(s)
                    setError(null)
                  }}
                  invalid={!!error && !to}
                  className="md:pl-9"
                />
              </motion.div>

              <motion.button
                type="button"
                onClick={swap}
                aria-label="Swap from and to stations"
                whileTap={{ scale: 0.9 }}
                animate={{ rotate: swaps * 180 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="absolute top-1/2 right-5 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-border bg-card text-coach shadow-sm transition-colors hover:border-coach hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:right-auto md:left-1/2 md:-translate-x-1/2"
              >
                <ArrowRightLeft className="size-4.5 rotate-90 md:rotate-0" />
              </motion.button>
            </div>

            <div className="grid grid-cols-2 divide-x divide-border md:col-span-2 md:border-t md:border-border lg:col-span-2 lg:border-t-0 lg:border-l">
              {/* Journey date */}
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger
                  className="flex min-w-0 flex-col px-5 py-4 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/60"
                  aria-label={`Journey date, ${format(date, "EEEE d MMMM")}. Change date`}
                >
                  <span className="text-xs font-medium text-muted-foreground">Journey date</span>
                  <span className="font-signage mt-1 flex items-center gap-2 text-[1.6rem] leading-tight font-semibold">
                    {format(date, "d MMM")}
                    <CalendarDays className="size-4 text-coach" />
                  </span>
                  <span className="mt-0.5 h-5 truncate text-sm text-muted-foreground">
                    {format(date, "EEEE")}, {relativeDay(date, today).toLowerCase()}
                  </span>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-2">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => {
                      if (d) setDate(d)
                      setDateOpen(false)
                    }}
                    defaultMonth={date}
                    disabled={[{ before: today }, { after: lastDay }]}
                    className="[--cell-size:--spacing(9)]"
                  />
                  <p className="px-2 pb-1 text-xs text-muted-foreground">
                    Tickets open {site.rules.advanceBookingDays} days before the journey.
                  </p>
                </PopoverContent>
              </Popover>

              {/* Seat class */}
              <div className="relative flex min-w-0 flex-col px-5 py-4 focus-within:bg-muted/50">
                <label htmlFor={`${ids}-class`} className="text-xs font-medium text-muted-foreground">
                  Class
                </label>
                <select
                  id={`${ids}-class`}
                  value={seatClass}
                  onChange={(e) => setSeatClass(e.target.value)}
                  className="font-signage mt-1 w-full min-w-0 appearance-none truncate bg-transparent pr-6 text-[1.6rem] leading-tight font-semibold outline-none"
                >
                  <option value="">Any class</option>
                  {seatClasses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  className="pointer-events-none absolute top-[2.35rem] right-4 size-4 text-muted-foreground"
                />
                <span className="mt-0.5 h-5 truncate text-sm text-muted-foreground">
                  {seatClasses.find((c) => c.code === seatClass)?.nameBn ?? "AC and non-AC"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stub */}
        <div className="flex h-[5.25rem] items-center gap-3 border-t-2 border-dashed border-border bg-secondary/60 px-4 lg:h-auto lg:flex-col lg:items-stretch lg:justify-center lg:gap-4 lg:border-t-0 lg:border-l-2 lg:px-5 lg:py-5">
          <p className="hidden text-xs leading-snug text-muted-foreground lg:block">
            Up to {site.rules.maxSeatsPerBooking} seats per booking. We hold them for{" "}
            {site.rules.holdMinutes} minutes while you pay.
          </p>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            className="font-signage flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-coach text-xl font-semibold text-white transition-colors hover:bg-coach-deep focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:h-14 lg:flex-none dark:text-ink dark:hover:bg-coach/85"
          >
            <Search className="size-5" />
            Search trains
          </motion.button>
        </div>
      </form>

      <div aria-live="polite" className="min-h-0">
        <AnimatePresence>
          {error ? (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 inline-block rounded-lg bg-signal px-3 py-1.5 text-sm font-medium text-white"
            >
              {error}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}
