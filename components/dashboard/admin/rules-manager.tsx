"use client"

import { Plus, RotateCcw, Save, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, apiFetch } from "@/lib/api"
import {
  formatAdminDateTime,
  type AdminBookingRules,
  type AdminRulesResponse,
  type FareRule,
  type RefundTier,
} from "@/lib/admin"
import { SEAT_CLASSES, seatClassName, type SeatClass } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"

type FareDraft = { class: SeatClass; baseFare: string; perKmFare: string }
type TierDraft = { minHoursBeforeDeparture: string; refundPercent: string }
type SettingsDraft = {
  holdMinutes: string
  advanceBookingDays: string
  maxSeatsPerBooking: string
  serviceCharge: string
  offlineQuotaPercent: string
}

function fareDrafts(rules: AdminBookingRules): FareDraft[] {
  return SEAT_CLASSES.map((code) => {
    const row = rules.fareTable.find((entry) => entry.class === code)
    return {
      class: code,
      baseFare: String(row?.baseFare ?? 0),
      perKmFare: String(row?.perKmFare ?? 0),
    }
  })
}

function tierDrafts(rules: AdminBookingRules): TierDraft[] {
  return rules.refundTiers.map((tier) => ({
    minHoursBeforeDeparture: String(tier.minHoursBeforeDeparture),
    refundPercent: String(tier.refundPercent),
  }))
}

function settingDrafts(rules: AdminBookingRules): SettingsDraft {
  return {
    holdMinutes: String(rules.holdMinutes),
    advanceBookingDays: String(rules.advanceBookingDays),
    maxSeatsPerBooking: String(rules.maxSeatsPerBooking),
    serviceCharge: String(rules.serviceCharge),
    offlineQuotaPercent: String(rules.offlineQuotaPercent),
  }
}

export function RulesManager({ initial }: { initial: AdminBookingRules }) {
  const router = useRouter()
  const [baseline, setBaseline] = useState<AdminBookingRules>(initial)
  const [fares, setFares] = useState<FareDraft[]>(() => fareDrafts(initial))
  const [tiers, setTiers] = useState<TierDraft[]>(() => tierDrafts(initial))
  const [settings, setSettings] = useState<SettingsDraft>(() =>
    settingDrafts(initial)
  )
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  function setFare(
    index: number,
    key: "baseFare" | "perKmFare",
    value: string
  ) {
    setFares((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    )
    setNotice(null)
  }

  function setTier(index: number, key: keyof TierDraft, value: string) {
    setTiers((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    )
    setNotice(null)
  }

  function setSetting(key: keyof SettingsDraft, value: string) {
    setSettings((current) => ({ ...current, [key]: value }))
    setNotice(null)
  }

  function applyRules(rules: AdminBookingRules) {
    setFares(fareDrafts(rules))
    setTiers(tierDrafts(rules))
    setSettings(settingDrafts(rules))
    setUpdatedAt(rules.updatedAt)
  }

  function reset() {
    applyRules(baseline)
    setError(null)
    setNotice(null)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setNotice(null)

    const body = {
      fareTable: fares.map<FareRule>((row) => ({
        class: row.class,
        baseFare: Number(row.baseFare) || 0,
        perKmFare: Number(row.perKmFare) || 0,
      })),
      refundTiers: tiers.map<RefundTier>((row) => ({
        minHoursBeforeDeparture: Number(row.minHoursBeforeDeparture) || 0,
        refundPercent: Number(row.refundPercent) || 0,
      })),
      holdMinutes: Number(settings.holdMinutes),
      advanceBookingDays: Number(settings.advanceBookingDays),
      maxSeatsPerBooking: Number(settings.maxSeatsPerBooking),
      serviceCharge: Number(settings.serviceCharge),
      offlineQuotaPercent: Number(settings.offlineQuotaPercent),
    }

    try {
      const result = await apiFetch<AdminRulesResponse>("/admin/rules", {
        method: "PUT",
        json: body,
      })
      applyRules(result.rules)
      setBaseline(result.rules)
      setNotice("Fares and rules saved. New bookings use these values.")
      router.refresh()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "That didn't work. Try again."
      )
    } finally {
      setPending(false)
    }
  }

  const tierTotal = tiers.length

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <section
        aria-labelledby="fare-table-heading"
        className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
      >
        <div className="border-b border-border/70 px-5 py-4">
          <h2
            id="fare-table-heading"
            className="font-signage text-lg font-semibold"
          >
            Fare table
          </h2>
          <p className="text-sm text-muted-foreground">
            A segment costs the base fare plus the per-kilometre rate times its
            distance. The preview shows a 300 km journey.
          </p>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[38rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Class</TableHead>
                <TableHead>Base fare (BDT)</TableHead>
                <TableHead>Per km (BDT)</TableHead>
                <TableHead className="pr-5 text-right">300 km fare</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fares.map((row, index) => {
                const preview =
                  (Number(row.baseFare) || 0) +
                  (Number(row.perKmFare) || 0) * 300
                return (
                  <TableRow key={row.class}>
                    <TableCell className="pl-5">
                      <p className="font-medium">{seatClassName(row.class)}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {row.class}
                      </p>
                    </TableCell>
                    <TableCell>
                      <label
                        htmlFor={`fare-base-${row.class}`}
                        className="sr-only"
                      >
                        {seatClassName(row.class)} base fare
                      </label>
                      <Input
                        id={`fare-base-${row.class}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.baseFare}
                        onChange={(event) =>
                          setFare(index, "baseFare", event.target.value)
                        }
                        className="h-9 w-28"
                        required
                      />
                    </TableCell>
                    <TableCell>
                      <label
                        htmlFor={`fare-km-${row.class}`}
                        className="sr-only"
                      >
                        {seatClassName(row.class)} per kilometre fare
                      </label>
                      <Input
                        id={`fare-km-${row.class}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.perKmFare}
                        onChange={(event) =>
                          setFare(index, "perKmFare", event.target.value)
                        }
                        className="h-9 w-28"
                        required
                      />
                    </TableCell>
                    <TableCell className="pr-5 text-right font-semibold tabular-nums">
                      {formatTaka(Math.round(preview))}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section
          aria-labelledby="refund-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="refund-heading"
                className="font-signage text-lg font-semibold"
              >
                Refund tiers
              </h2>
              <p className="text-sm text-muted-foreground">
                The first tier whose minimum hours have passed is applied. The
                service charge is never refunded.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setTiers((current) => [
                  ...current,
                  { minHoursBeforeDeparture: "0", refundPercent: "0" },
                ])
              }
            >
              <Plus /> Add tier
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {tiers.length ? (
              tiers.map((tier, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-lg border border-border/70 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                >
                  <AdminField
                    id={`tier-hours-${index}`}
                    label="Hours before departure"
                    hint="0 means up to departure."
                  >
                    <Input
                      id={`tier-hours-${index}`}
                      type="number"
                      min={0}
                      step="0.5"
                      value={tier.minHoursBeforeDeparture}
                      onChange={(event) =>
                        setTier(
                          index,
                          "minHoursBeforeDeparture",
                          event.target.value
                        )
                      }
                      className="h-9"
                      required
                    />
                  </AdminField>
                  <AdminField
                    id={`tier-percent-${index}`}
                    label="Refund percent"
                  >
                    <Input
                      id={`tier-percent-${index}`}
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={tier.refundPercent}
                      onChange={(event) =>
                        setTier(index, "refundPercent", event.target.value)
                      }
                      className="h-9"
                      required
                    />
                  </AdminField>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove refund tier ${index + 1}`}
                    title="Remove this tier"
                    className="text-muted-foreground hover:text-signal"
                    disabled={tierTotal === 1}
                    onClick={() =>
                      setTiers((current) =>
                        current.filter((_, row) => row !== index)
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
                No refund tiers. Cancellations would refund nothing.
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="settings-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <h2
            id="settings-heading"
            className="font-signage text-lg font-semibold"
          >
            Booking settings
          </h2>
          <p className="text-sm text-muted-foreground">
            Changes apply to new holds and bookings, not to tickets already
            sold.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <AdminField
              id="rule-hold"
              label="Seat hold (minutes)"
              hint="How long an unpaid online booking keeps its seats."
            >
              <Input
                id="rule-hold"
                type="number"
                min={1}
                max={120}
                value={settings.holdMinutes}
                onChange={(event) =>
                  setSetting("holdMinutes", event.target.value)
                }
                className="h-9"
                required
              />
            </AdminField>
            <AdminField
              id="rule-advance"
              label="Advance booking (days)"
              hint="Includes today, up to 90 days ahead."
            >
              <Input
                id="rule-advance"
                type="number"
                min={1}
                max={90}
                value={settings.advanceBookingDays}
                onChange={(event) =>
                  setSetting("advanceBookingDays", event.target.value)
                }
                className="h-9"
                required
              />
            </AdminField>
            <AdminField id="rule-seats" label="Max seats per booking">
              <Input
                id="rule-seats"
                type="number"
                min={1}
                max={10}
                value={settings.maxSeatsPerBooking}
                onChange={(event) =>
                  setSetting("maxSeatsPerBooking", event.target.value)
                }
                className="h-9"
                required
              />
            </AdminField>
            <AdminField
              id="rule-service"
              label="Service charge (BDT per seat)"
              hint="Added to every booking and not refunded."
            >
              <Input
                id="rule-service"
                type="number"
                min={0}
                max={5000}
                step="0.01"
                value={settings.serviceCharge}
                onChange={(event) =>
                  setSetting("serviceCharge", event.target.value)
                }
                className="h-9"
                required
              />
            </AdminField>
            <AdminField
              id="rule-quota"
              label="Counter quota (%)"
              hint="Default share of seats kept for station counters."
              className="sm:col-span-2 lg:col-span-1 xl:col-span-2"
            >
              <Input
                id="rule-quota"
                type="number"
                min={0}
                max={50}
                step="0.1"
                value={settings.offlineQuotaPercent}
                onChange={(event) =>
                  setSetting("offlineQuotaPercent", event.target.value)
                }
                className="h-9"
                required
              />
            </AdminField>
          </div>
        </section>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="rounded-lg border border-coach/25 bg-coach/5 px-3 py-2 text-sm text-coach"
        >
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Last updated {formatAdminDateTime(updatedAt)}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={reset}
            disabled={pending}
          >
            <RotateCcw /> Reset
          </Button>
          <Button type="submit" disabled={pending}>
            <Save /> {pending ? "Saving…" : "Save fares and rules"}
          </Button>
        </div>
      </div>
    </form>
  )
}
