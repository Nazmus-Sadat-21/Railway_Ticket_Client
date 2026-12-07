import { Armchair } from "lucide-react"

import { seatKey, type SeatMapCoach, type SeatMapSeat, type SeatStatus } from "@/lib/booking"
import { cn } from "@/lib/utils"

const STATUS_LABEL: Record<SeatStatus, string> = {
  AVAILABLE: "available",
  HELD: "on hold for another passenger",
  BOOKED: "booked",
}

export function SeatLegend() {
  const items = [
    { label: "Available", className: "bg-card ring-1 ring-border" },
    { label: "Your seat", className: "bg-coach" },
    { label: "On hold", className: "bg-mustard/40" },
    { label: "Booked", className: "bg-muted-foreground/25" },
  ]
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("size-3.5 rounded", item.className)} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** Lays seats out by their row and column, with an aisle down the middle of wide coaches. */
export function CoachGrid({
  coach,
  selectedKeys,
  atLimit,
  onToggle,
  disabled = false,
}: {
  coach: SeatMapCoach
  selectedKeys: Set<string>
  atLimit: boolean
  onToggle: (coach: SeatMapCoach, seat: SeatMapSeat) => void
  /** Read-only mode for trips that are already closed for booking. */
  disabled?: boolean
}) {
  // The API sorts seat numbers as text (1, 10, 11, 2…). Row order keeps Tab moving seat by seat.
  const seats = [...coach.seats].sort((a, b) => a.row - b.row || a.column - b.column)
  const columns = Math.max(1, ...seats.map((seat) => seat.column))
  const aisleAfter = columns > 2 ? Math.ceil(columns / 2) : 0
  const tracks: string[] = []
  for (let column = 1; column <= columns; column += 1) {
    tracks.push("minmax(2.25rem, 3rem)")
    if (column === aisleAfter) tracks.push("minmax(0.75rem, 1.5rem)")
  }

  return (
    <div className="mt-5 overflow-x-auto pb-1">
      <p className="mb-3 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Armchair className="mr-1 inline size-3.5 align-[-2px]" /> Front of coach
      </p>
      <div
        role="group"
        aria-label={`Seats in coach ${coach.coachCode}`}
        className="mx-auto grid w-max gap-2"
        style={{ gridTemplateColumns: tracks.join(" ") }}
      >
        {seats.map((seat) => {
          const key = seatKey({
            coachCode: coach.coachCode,
            seatNo: seat.seatNo,
          })
          const isSelected = selectedKeys.has(key)
          const unavailable = seat.status !== "AVAILABLE"
          const blocked = disabled || (!isSelected && (unavailable || atLimit))
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(coach, seat)}
              disabled={unavailable || disabled}
              aria-pressed={isSelected}
              aria-disabled={blocked || undefined}
              aria-label={`Seat ${key}, ${isSelected ? "selected" : STATUS_LABEL[seat.status]}`}
              title={`Seat ${key}`}
              style={{
                gridRow: seat.row,
                gridColumn: seat.column + (aisleAfter && seat.column > aisleAfter ? 1 : 0),
              }}
              className={cn(
                "grid h-10 place-items-center rounded-lg text-xs font-semibold tabular-nums transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                isSelected && "bg-coach text-white shadow-sm dark:text-ink",
                !isSelected &&
                  seat.status === "AVAILABLE" &&
                  "bg-card ring-1 ring-border hover:bg-coach/10 hover:ring-coach",
                seat.status === "HELD" && "cursor-not-allowed bg-mustard/40 text-ink/50",
                seat.status === "BOOKED" &&
                  "cursor-not-allowed bg-muted-foreground/25 text-muted-foreground/60",
                !isSelected &&
                  seat.status === "AVAILABLE" &&
                  atLimit &&
                  "cursor-not-allowed opacity-50",
                disabled && "cursor-not-allowed opacity-60"
              )}
            >
              {seat.seatNo}
            </button>
          )
        })}
      </div>
    </div>
  )
}
