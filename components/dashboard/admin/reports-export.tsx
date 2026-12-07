"use client"

import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"

type DayRow = {
  date: string
  revenue: number
  refunds: number
  payments: number
}
type RouteRow = {
  name: string | null
  bookings: number
  seats: number
  revenue: number
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? "")
          return `"${text.replace(/"/g, '""')}"`
        })
        .join(",")
    )
    .join("\r\n")

  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function ReportsExport({
  days,
  routes,
}: {
  days: DayRow[]
  routes: RouteRow[]
}) {
  function exportRevenue() {
    downloadCsv("rail-jatri-revenue.csv", [
      ["Date", "Payments", "Revenue (BDT)", "Refunds (BDT)", "Net (BDT)"],
      ...days.map((day) => [
        day.date,
        day.payments,
        day.revenue,
        day.refunds,
        day.revenue - day.refunds,
      ]),
    ])
  }

  function exportRoutes() {
    downloadCsv("rail-jatri-routes.csv", [
      ["Route", "Bookings", "Seats", "Revenue (BDT)"],
      ...routes.map((route) => [
        route.name ?? "Removed route",
        route.bookings,
        route.seats,
        route.revenue,
      ]),
    ])
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={exportRevenue}>
        <Download /> Revenue CSV
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={exportRoutes}>
        <Download /> Routes CSV
      </Button>
    </div>
  )
}
