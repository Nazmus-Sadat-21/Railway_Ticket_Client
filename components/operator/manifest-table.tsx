"use client"

import { Search, X } from "lucide-react"
import { useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { seatClassName } from "@/lib/data/classes"
import type { ManifestPassenger } from "@/lib/operator"
import { DHAKA_TZ } from "@/lib/time"
import { cn } from "@/lib/utils"

const CHECK_IN_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TZ,
  hour: "2-digit",
  minute: "2-digit",
})

function formatCheckInTime(iso: string) {
  return CHECK_IN_FORMAT.format(new Date(iso))
}

export function ManifestTable({ passengers }: { passengers: ManifestPassenger[] }) {
  const [query, setQuery] = useState("")
  const [coach, setCoach] = useState("")
  const [seatClass, setSeatClass] = useState("")
  const [boarding, setBoarding] = useState("")

  const coaches = useMemo(
    () => Array.from(new Set(passengers.map((passenger) => passenger.coachCode))).sort(),
    [passengers]
  )
  const classes = useMemo(
    () => Array.from(new Set(passengers.map((passenger) => passenger.class))),
    [passengers]
  )

  const search = query.trim().toLowerCase()
  const rows = passengers.filter((passenger) => {
    if (coach && passenger.coachCode !== coach) return false
    if (seatClass && passenger.class !== seatClass) return false
    if (boarding === "boarded" && !passenger.used) return false
    if (boarding === "waiting" && passenger.used) return false
    if (!search) return true
    return [
      passenger.passengerName,
      passenger.passengerPhone,
      passenger.pnr,
      passenger.seatNo,
      passenger.bookingId,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search)
  })

  const filtered = !!search || !!coach || !!seatClass || !!boarding

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <label htmlFor="manifest-search" className="mb-1.5 block text-sm font-medium">
            Find a passenger
          </label>
          <Search className="pointer-events-none absolute top-[2.15rem] left-3 size-4 text-muted-foreground" />
          <Input
            id="manifest-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, PNR, phone or seat"
            className="h-9 pl-9"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="manifest-coach" className="text-sm font-medium">
            Coach
          </label>
          <NativeSelect
            id="manifest-coach"
            value={coach}
            onChange={(event) => setCoach(event.target.value)}
            className="w-32 [&>select]:h-9"
          >
            <NativeSelectOption value="">All coaches</NativeSelectOption>
            {coaches.map((code) => (
              <NativeSelectOption key={code} value={code}>
                {code}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="manifest-class" className="text-sm font-medium">
            Class
          </label>
          <NativeSelect
            id="manifest-class"
            value={seatClass}
            onChange={(event) => setSeatClass(event.target.value)}
            className="w-40 [&>select]:h-9"
          >
            <NativeSelectOption value="">All classes</NativeSelectOption>
            {classes.map((code) => (
              <NativeSelectOption key={code} value={code}>
                {seatClassName(code)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="manifest-boarding" className="text-sm font-medium">
            Boarding
          </label>
          <NativeSelect
            id="manifest-boarding"
            value={boarding}
            onChange={(event) => setBoarding(event.target.value)}
            className="w-36 [&>select]:h-9"
          >
            <NativeSelectOption value="">Everyone</NativeSelectOption>
            <NativeSelectOption value="boarded">Checked in</NativeSelectOption>
            <NativeSelectOption value="waiting">Not yet</NativeSelectOption>
          </NativeSelect>
        </div>

        {filtered ? (
          <Button
            type="button"
            variant="ghost"
            className="h-9"
            onClick={() => {
              setQuery("")
              setCoach("")
              setSeatClass("")
              setBoarding("")
            }}
          >
            <X /> Clear
          </Button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Passenger</TableHead>
              <TableHead>PNR</TableHead>
              <TableHead>Seat</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Journey</TableHead>
              <TableHead className="pr-5">Boarding</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((passenger) => (
                <TableRow key={`${passenger.bookingId}-${passenger.coachCode}-${passenger.seatNo}`}>
                  <TableCell className="pl-5">
                    <p className="font-medium">{passenger.passengerName}</p>
                    <p className="text-xs text-muted-foreground">
                      {passenger.passengerPhone}
                      {passenger.channel === "COUNTER" ? " · counter sale" : ""}
                    </p>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold">{passenger.pnr}</TableCell>
                  <TableCell className="font-mono text-sm">
                    {passenger.coachCode}-{passenger.seatNo}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {seatClassName(passenger.class)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {passenger.from?.code ?? "—"} → {passenger.to?.code ?? "—"}
                  </TableCell>
                  <TableCell className="pr-5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        passenger.used
                          ? "bg-coach/12 text-coach"
                          : "bg-mustard/25 text-ink"
                      )}
                    >
                      {passenger.used ? "Checked in" : "Not yet"}
                    </Badge>
                    {passenger.usedAt ? (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {formatCheckInTime(passenger.usedAt)}
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                  {passengers.length
                    ? "Nobody matches these filters."
                    : "No confirmed passengers on this trip yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        {rows.length} of {passengers.length} passenger{passengers.length === 1 ? "" : "s"} shown.
        Boarding is recorded when a ticket QR is scanned on the day of travel.
      </p>
    </div>
  )
}
