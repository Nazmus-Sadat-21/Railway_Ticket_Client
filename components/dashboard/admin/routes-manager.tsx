"use client"

import { MapPinned, Pencil, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { DeleteButton } from "@/components/dashboard/admin/delete-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { ApiError, apiFetch } from "@/lib/api"
import type { AdminRoute, AdminStation } from "@/lib/network"
import { formatMinutes } from "@/lib/network"
import { cn } from "@/lib/utils"

type StopDraft = {
  stationId: string
  arrival: string
  departure: string
  distance: string
}

type Draft = {
  name: string
  nameBn: string
  isActive: boolean
  stops: StopDraft[]
}

function blankStop(previous?: StopDraft): StopDraft {
  return {
    stationId: "",
    arrival: previous ? String(Number(previous.departure) + 30) : "0",
    departure: previous ? String(Number(previous.departure) + 35) : "0",
    distance: previous ? String(Number(previous.distance) + 50) : "0",
  }
}

function draftFrom(route: AdminRoute | null): Draft {
  return {
    name: route?.name ?? "",
    nameBn: route?.nameBn ?? "",
    isActive: route?.isActive ?? true,
    stops: route?.stops.length
      ? route.stops.map((stop) => ({
          stationId: stop.stationId,
          arrival: String(stop.arrivalOffsetMin),
          departure: String(stop.departureOffsetMin),
          distance: String(stop.distanceKm),
        }))
      : [blankStop(), blankStop()],
  }
}

export function RoutesManager({
  routes,
  stations,
}: {
  routes: AdminRoute[]
  stations: AdminStation[]
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminRoute | null>(null)

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {routes.length} route{routes.length === 1 ? "" : "s"} across the network
        </p>
        <Button
          onClick={() => {
            setEditing(null)
            setOpen(true)
          }}
        >
          <Plus /> Add route
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Route</TableHead>
              <TableHead>Stops</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Journey</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {routes.length ? (
              routes.map((route) => {
                const last = route.stops[route.stops.length - 1]
                return (
                  <TableRow key={route.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-coach/10 text-coach">
                          <MapPinned className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{route.name}</p>
                          {route.nameBn ? (
                            <p className="truncate text-xs text-muted-foreground">{route.nameBn}</p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">{route.stops.length}</TableCell>
                    <TableCell>
                      <p className="max-w-[16rem] truncate text-sm text-muted-foreground">
                        {route.stops
                          .map((stop) => stop.station?.code ?? "?")
                          .join(" → ")}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {last ? formatMinutes(last.departureOffsetMin) : "—"}
                      {last ? (
                        <span className="block text-xs">
                          {last.distanceKm.toLocaleString()} km
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "border-transparent",
                          route.isActive
                            ? "bg-coach/12 text-coach"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {route.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${route.name}`}
                          title={`Edit ${route.name}`}
                          onClick={() => {
                            setEditing(route)
                            setOpen(true)
                          }}
                        >
                          <Pencil />
                        </Button>
                        <DeleteButton
                          path={`/admin/routes/${route.id}`}
                          title={`Delete ${route.name}?`}
                          description="A route with scheduled trips cannot be deleted. Deactivate it instead."
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                  No routes yet. A route needs at least two stations with travel times.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <RouteDialog
        key={editing?.id ?? "new"}
        route={editing}
        stations={stations}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}

function RouteDialog({
  route,
  stations,
  open,
  onOpenChange,
}: {
  route: AdminRoute | null
  stations: AdminStation[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(() => draftFrom(route))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateStop(index: number, patch: Partial<StopDraft>) {
    setDraft((current) => ({
      ...current,
      stops: current.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)),
    }))
  }

  function addStop() {
    setDraft((current) => ({
      ...current,
      stops: [...current.stops, blankStop(current.stops[current.stops.length - 1])],
    }))
  }

  function removeStop(index: number) {
    setDraft((current) => ({
      ...current,
      stops: current.stops.filter((_, i) => i !== index),
    }))
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const chosen = new Set<string>()
    for (const [index, stop] of draft.stops.entries()) {
      if (!stop.stationId) {
        setError(`Choose the station for stop ${index + 1}.`)
        return
      }
      if (chosen.has(stop.stationId)) {
        setError("A station can only appear once on a route.")
        return
      }
      chosen.add(stop.stationId)
      if (Number(stop.departure) < Number(stop.arrival)) {
        setError(`Stop ${index + 1} cannot depart before it arrives.`)
        return
      }
    }

    for (let i = 1; i < draft.stops.length; i += 1) {
      if (Number(draft.stops[i].arrival) < Number(draft.stops[i - 1].departure)) {
        setError(`Stop ${i + 1} arrives before the train leaves stop ${i}.`)
        return
      }
      if (Number(draft.stops[i].distance) < Number(draft.stops[i - 1].distance)) {
        setError("The distance must increase along the route.")
        return
      }
    }

    setPending(true)
    const body = {
      name: draft.name.trim(),
      nameBn: draft.nameBn.trim(),
      isActive: draft.isActive,
      stops: draft.stops.map((stop, index) => ({
        stationId: stop.stationId,
        order: index,
        arrivalOffsetMin: Number(stop.arrival),
        departureOffsetMin: Number(stop.departure),
        distanceKm: Number(stop.distance),
      })),
    }

    try {
      if (route) {
        await apiFetch(`/admin/routes/${route.id}`, { method: "PATCH", json: body })
      } else {
        await apiFetch("/admin/routes", { method: "POST", json: body })
      }
      onOpenChange(false)
      router.refresh()
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) setFieldErrors(caught.errors)
      setError(caught instanceof ApiError ? caught.message : "That didn't work. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{route ? `Edit ${route.name}` : "Add a route"}</DialogTitle>
          <DialogDescription>
            Times are minutes after the train leaves the first stop. Distances are kilometres from
            there too.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField id="route-name" label="Name" error={fieldErrors.name}>
              <Input
                id="route-name"
                value={draft.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="Dhaka to Chattogram"
                className="h-10"
                required
              />
            </AdminField>
            <AdminField id="route-name-bn" label="Name in Bangla" error={fieldErrors.nameBn}>
              <Input
                id="route-name-bn"
                value={draft.nameBn}
                onChange={(event) => set("nameBn", event.target.value)}
                placeholder="ঢাকা থেকে চট্টগ্রাম"
                className="h-10"
              />
            </AdminField>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Checkbox
              checked={draft.isActive}
              onCheckedChange={(checked) => set("isActive", checked)}
            />
            Open for scheduling
          </label>

          <section aria-labelledby="stops-heading" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 id="stops-heading" className="font-signage text-base font-semibold">
                  Stops
                </h3>
                <p className="text-xs text-muted-foreground">
                  {draft.stops.length} stop{draft.stops.length === 1 ? "" : "s"}, in travel order
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addStop}>
                <Plus /> Add stop
              </Button>
            </div>

            <div className="hidden gap-3 px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:grid sm:grid-cols-[1.6fr_5rem_5rem_5rem_2rem]">
              <span>Station</span>
              <span>Arrive</span>
              <span>Depart</span>
              <span>Distance</span>
              <span />
            </div>

            <div className="flex flex-col gap-3">
              {draft.stops.map((stop, index) => (
                <div
                  key={index}
                  className="grid items-end gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 sm:grid-cols-[1.6fr_5rem_5rem_5rem_2rem]"
                >
                  <AdminField id={`stop-station-${index}`} label={`Stop ${index + 1}`}>
                    <NativeSelect
                      id={`stop-station-${index}`}
                      value={stop.stationId}
                      onChange={(event) => updateStop(index, { stationId: event.target.value })}
                      className="w-full [&>select]:h-10"
                      required
                    >
                      <NativeSelectOption value="">Choose station</NativeSelectOption>
                      {stations.map((station) => (
                        <NativeSelectOption key={station.id} value={station.id}>
                          {station.code} · {station.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </AdminField>
                  <AdminField id={`stop-arrival-${index}`} label="Arrive (min)">
                    <Input
                      id={`stop-arrival-${index}`}
                      type="number"
                      min={0}
                      value={stop.arrival}
                      onChange={(event) => updateStop(index, { arrival: event.target.value })}
                      className="h-10"
                      required
                    />
                  </AdminField>
                  <AdminField id={`stop-departure-${index}`} label="Depart (min)">
                    <Input
                      id={`stop-departure-${index}`}
                      type="number"
                      min={0}
                      value={stop.departure}
                      onChange={(event) => updateStop(index, { departure: event.target.value })}
                      className="h-10"
                      required
                    />
                  </AdminField>
                  <AdminField id={`stop-distance-${index}`} label="Km">
                    <Input
                      id={`stop-distance-${index}`}
                      type="number"
                      min={0}
                      step="any"
                      value={stop.distance}
                      onChange={(event) => updateStop(index, { distance: event.target.value })}
                      className="h-10"
                      required
                    />
                  </AdminField>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove stop ${index + 1}`}
                    disabled={draft.stops.length === 2}
                    onClick={() => removeStop(index)}
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>

            {fieldErrors.stops ? (
              <p className="text-sm text-signal">{fieldErrors.stops}</p>
            ) : null}
          </section>

          {error ? (
            <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : route ? "Save changes" : "Add route"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
