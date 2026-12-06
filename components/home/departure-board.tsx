"use client"

import { useEffect, useState } from "react"

import { seatClassName } from "@/lib/data/classes"
import { findStation } from "@/lib/data/stations"
import type { Departure } from "@/lib/data/trains"
import { formatClock } from "@/lib/site"
import { dhakaMinutesNow } from "@/lib/time"
import { cn } from "@/lib/utils"

type Status = { label: string; tone: "ok" | "boarding" | "late" | "gone" | "later" }

function statusFor(dep: Departure, now: number, tomorrow: boolean): Status {
  if (tomorrow) return { label: "Tomorrow", tone: "later" }
  const leaves = dep.departs + dep.delayMinutes
  if (now > leaves) return { label: "Departed", tone: "gone" }
  if (dep.delayMinutes > 0) return { label: `Late ${dep.delayMinutes} min`, tone: "late" }
  if (leaves - now <= 20) return { label: "Boarding", tone: "boarding" }
  return { label: "On time", tone: "ok" }
}

const ROWS = 7

function upcoming(departures: Departure[], now: number) {
  const sorted = [...departures].sort((a, b) => a.departs - b.departs)
  // Keep a train on the board for 10 minutes after it leaves.
  const today = sorted
    .filter((d) => d.departs + d.delayMinutes >= now - 10)
    .map((d) => ({ dep: d, tomorrow: false }))
  const tomorrow = sorted.map((d) => ({ dep: d, tomorrow: true }))
  return [...today, ...tomorrow].slice(0, ROWS)
}

const toneClass: Record<Status["tone"], string> = {
  ok: "text-[#7fe0ad]",
  boarding: "bg-[#7fe0ad] text-ink",
  late: "text-mustard",
  gone: "text-white/40",
  later: "text-white/55",
}

export function DepartureBoard({
  departures,
  initialNow,
}: {
  departures: Departure[]
  initialNow: number
}) {
  const [now, setNow] = useState(initialNow)

  useEffect(() => {
    const tick = () => setNow(dhakaMinutesNow())
    tick()
    const timer = setInterval(tick, 20_000)
    return () => clearInterval(timer)
  }, [])

  const rows = upcoming(departures, now)

  return (
    <div className="overflow-hidden rounded-2xl bg-[#0d2219] text-white shadow-[0_30px_60px_-30px_rgb(7_45_29/0.6)] ring-1 ring-black/5 dark:ring-white/10">
      <div className="flex items-end justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
        <div>
          <p className="font-signage text-xl font-semibold sm:text-2xl">Departures</p>
          <p lang="bn" className="text-sm text-white/60">
            কমলাপুর থেকে ছাড়ছে
          </p>
        </div>
        <p className="text-right">
          <span className="block text-xs text-white/50">Dhaka time</span>
          <time className="font-signage text-3xl leading-none font-semibold text-mustard tabular-nums">
            {formatClock(now)}
          </time>
        </p>
      </div>

      <table className="w-full text-left">
        <caption className="sr-only">Next trains leaving Dhaka (Kamalapur), demo timetable</caption>
        <thead className="hidden text-xs text-white/45 sm:table-header-group">
          <tr>
            <th scope="col" className="py-2.5 pl-6 font-medium">Time</th>
            <th scope="col" className="py-2.5 font-medium">Train</th>
            <th scope="col" className="py-2.5 font-medium">To</th>
            <th scope="col" className="py-2.5 text-center font-medium">Platform</th>
            <th scope="col" className="py-2.5 pr-6 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ dep, tomorrow }) => {
            const status = statusFor(dep, now, tomorrow)
            const dest = findStation(dep.toCode)
            return (
              <tr
                key={`${dep.number}-${tomorrow}`}
                className={cn(
                  "border-t border-white/[0.07] align-top sm:align-middle",
                  status.tone === "gone" && "opacity-60"
                )}
              >
                <td className="py-3.5 pr-3 pl-5 sm:pl-6">
                  <span className="font-signage text-2xl font-semibold text-mustard tabular-nums">
                    {formatClock(dep.departs)}
                  </span>
                </td>
                <td className="py-3.5 pr-3">
                  <span className="block font-semibold">{dep.name}</span>
                  <span className="block text-xs text-white/55 tabular-nums">
                    {dep.number}
                    <span className="sm:hidden">, platform {dep.platform}</span>
                    <span className="ml-2 hidden text-white/40 md:inline">
                      {dep.classes.map(seatClassName).join(", ")}
                    </span>
                  </span>
                  {/* Destination moves under the train name on phones */}
                  <span className="mt-1 block text-sm text-white/80 sm:hidden">
                    to {dest?.name}
                  </span>
                </td>
                <td className="hidden py-3.5 pr-3 sm:table-cell">
                  <span className="block">{dest?.name}</span>
                  <span lang="bn" className="block text-xs text-white/55">
                    {dest?.nameBn}
                  </span>
                </td>
                <td className="hidden py-3.5 text-center sm:table-cell">
                  <span className="font-signage inline-grid size-8 place-items-center rounded-md bg-white/10 text-lg font-semibold tabular-nums">
                    {dep.platform}
                  </span>
                </td>
                <td className="py-3.5 pr-5 text-right sm:pr-6">
                  <span
                    className={cn(
                      "inline-block rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
                      toneClass[status.tone]
                    )}
                  >
                    {status.label}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
