"use client"

import { Building2, Pencil, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AdminField } from "@/components/dashboard/admin/admin-field"
import { DeleteButton } from "@/components/dashboard/admin/delete-button"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ApiError, apiFetch } from "@/lib/api"
import type { AdminStation } from "@/lib/network"
import { cn } from "@/lib/utils"

type Draft = {
  name: string
  nameBn: string
  code: string
  city: string
  lat: string
  lng: string
  isActive: boolean
}

function draftFrom(station: AdminStation | null): Draft {
  return {
    name: station?.name ?? "",
    nameBn: station?.nameBn ?? "",
    code: station?.code ?? "",
    city: station?.city ?? "",
    lat: station?.location?.lat?.toString() ?? "",
    lng: station?.location?.lng?.toString() ?? "",
    isActive: station?.isActive ?? true,
  }
}

export function StationsManager({ stations }: { stations: AdminStation[] }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminStation | null>(null)

  function add() {
    setEditing(null)
    setOpen(true)
  }

  function edit(station: AdminStation) {
    setEditing(station)
    setOpen(true)
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {stations.length} station{stations.length === 1 ? "" : "s"} on the network
        </p>
        <Button onClick={add}>
          <Plus /> Add station
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Station</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stations.length ? (
              stations.map((station) => (
                <TableRow key={station.id}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-coach/10 text-coach">
                        <Building2 className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium">{station.name}</p>
                        {station.nameBn ? (
                          <p className="truncate text-xs text-muted-foreground">{station.nameBn}</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold">{station.code}</TableCell>
                  <TableCell className="text-muted-foreground">{station.city}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        station.isActive
                          ? "bg-coach/12 text-coach"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {station.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${station.name}`}
                        title={`Edit ${station.name}`}
                        onClick={() => edit(station)}
                      >
                        <Pencil />
                      </Button>
                      <DeleteButton
                        path={`/admin/stations/${station.id}`}
                        title={`Delete ${station.name}?`}
                        description="Stations that a route, trip or staff account uses cannot be deleted. Deactivate them instead."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
                  No stations yet. Add the first one to start building routes.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <StationDialog
        key={editing?.id ?? "new"}
        station={editing}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}

function StationDialog({
  station,
  open,
  onOpenChange,
}: {
  station: AdminStation | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(() => draftFrom(station))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setFieldErrors({})

    const lat = draft.lat.trim()
    const lng = draft.lng.trim()
    const body = {
      name: draft.name.trim(),
      nameBn: draft.nameBn.trim(),
      code: draft.code.trim().toUpperCase(),
      city: draft.city.trim(),
      isActive: draft.isActive,
      ...(lat && lng ? { location: { lat: Number(lat), lng: Number(lng) } } : {}),
    }

    try {
      if (station) {
        await apiFetch(`/admin/stations/${station.id}`, { method: "PATCH", json: body })
      } else {
        await apiFetch("/admin/stations", { method: "POST", json: body })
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{station ? `Edit ${station.name}` : "Add a station"}</DialogTitle>
          <DialogDescription>
            Stations are the stops on every route. The code appears on tickets and in search.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField id="station-name" label="Name" error={fieldErrors.name}>
              <Input
                id="station-name"
                value={draft.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="Dhaka"
                className="h-10"
                required
              />
            </AdminField>
            <AdminField id="station-name-bn" label="Name in Bangla" error={fieldErrors.nameBn}>
              <Input
                id="station-name-bn"
                value={draft.nameBn}
                onChange={(event) => set("nameBn", event.target.value)}
                placeholder="ঢাকা"
                className="h-10"
              />
            </AdminField>
            <AdminField
              id="station-code"
              label="Code"
              hint="2 to 6 letters, shown on tickets."
              error={fieldErrors.code}
            >
              <Input
                id="station-code"
                value={draft.code}
                onChange={(event) => set("code", event.target.value.toUpperCase())}
                placeholder="DHK"
                className="h-10 font-mono uppercase"
                maxLength={6}
                required
              />
            </AdminField>
            <AdminField id="station-city" label="City" error={fieldErrors.city}>
              <Input
                id="station-city"
                value={draft.city}
                onChange={(event) => set("city", event.target.value)}
                placeholder="Dhaka"
                className="h-10"
                required
              />
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField id="station-lat" label="Latitude" hint="Optional, for maps.">
              <Input
                id="station-lat"
                type="number"
                step="any"
                value={draft.lat}
                onChange={(event) => set("lat", event.target.value)}
                placeholder="23.8103"
                className="h-10"
              />
            </AdminField>
            <AdminField id="station-lng" label="Longitude" hint="Fill both or leave both empty.">
              <Input
                id="station-lng"
                type="number"
                step="any"
                value={draft.lng}
                onChange={(event) => set("lng", event.target.value)}
                placeholder="90.4125"
                className="h-10"
              />
            </AdminField>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Checkbox
              checked={draft.isActive}
              onCheckedChange={(checked) => set("isActive", checked)}
            />
            Open for booking
          </label>

          {error ? (
            <p className="rounded-lg border border-signal/30 bg-signal/8 px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : station ? "Save changes" : "Add station"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
