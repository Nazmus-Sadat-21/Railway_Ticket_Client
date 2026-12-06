"use client"

import { Pencil, Plus, TrainFront, X } from "lucide-react"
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
import { seatClasses, type SeatClass } from "@/lib/data/classes"
import type { AdminTrain, Coach } from "@/lib/network"
import { cn } from "@/lib/utils"

type CoachDraft = {
  code: string
  class: SeatClass
  seatCount: string
  rows: string
  columns: string
}

type Draft = {
  name: string
  nameBn: string
  number: string
  isActive: boolean
  coaches: CoachDraft[]
}

function coachDraft(coach?: Coach): CoachDraft {
  return {
    code: coach?.code ?? "",
    class: coach?.class ?? "S_CHAIR",
    seatCount: coach ? String(coach.seatCount) : "60",
    rows: coach ? String(coach.layout.rows) : "12",
    columns: coach ? String(coach.layout.columns) : "5",
  }
}

function draftFrom(train: AdminTrain | null): Draft {
  return {
    name: train?.name ?? "",
    nameBn: train?.nameBn ?? "",
    number: train?.number ?? "",
    isActive: train?.isActive ?? true,
    coaches: train?.coaches.length ? train.coaches.map((coach) => coachDraft(coach)) : [coachDraft()],
  }
}

function seatsFor(coach: CoachDraft) {
  return Number(coach.seatCount) || 0
}

function capacityFor(coach: CoachDraft) {
  return (Number(coach.rows) || 0) * (Number(coach.columns) || 0)
}

export function TrainsManager({ trains }: { trains: AdminTrain[] }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminTrain | null>(null)

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {trains.length} train{trains.length === 1 ? "" : "s"} with coaches and seat layouts
        </p>
        <Button
          onClick={() => {
            setEditing(null)
            setOpen(true)
          }}
        >
          <Plus /> Add train
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Train</TableHead>
              <TableHead>Number</TableHead>
              <TableHead>Coaches</TableHead>
              <TableHead className="text-right">Seats</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trains.length ? (
              trains.map((train) => (
                <TableRow key={train.id}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-coach/10 text-coach">
                        <TrainFront className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium">{train.name}</p>
                        {train.nameBn ? (
                          <p className="truncate text-xs text-muted-foreground">{train.nameBn}</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold">{train.number}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {train.coaches.map((coach) => (
                        <span
                          key={coach.code}
                          className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
                        >
                          {coach.code} · {coach.seatCount}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {train.totalSeats}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        train.isActive
                          ? "bg-coach/12 text-coach"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {train.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${train.name}`}
                        title={`Edit ${train.name}`}
                        onClick={() => {
                          setEditing(train)
                          setOpen(true)
                        }}
                      >
                        <Pencil />
                      </Button>
                      <DeleteButton
                        path={`/admin/trains/${train.id}`}
                        title={`Delete ${train.name}?`}
                        description="A train with scheduled trips cannot be deleted. Deactivate it instead."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                  No trains yet. Add one with its coaches to schedule trips.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <TrainDialog
        key={editing?.id ?? "new"}
        train={editing}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}

function TrainDialog({
  train,
  open,
  onOpenChange,
}: {
  train: AdminTrain | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(() => draftFrom(train))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const totalSeats = draft.coaches.reduce((sum, coach) => sum + seatsFor(coach), 0)

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateCoach(index: number, patch: Partial<CoachDraft>) {
    setDraft((current) => ({
      ...current,
      coaches: current.coaches.map((coach, i) => (i === index ? { ...coach, ...patch } : coach)),
    }))
  }

  function addCoach() {
    setDraft((current) => ({
      ...current,
      coaches: [...current.coaches, coachDraft()],
    }))
  }

  function removeCoach(index: number) {
    setDraft((current) => ({
      ...current,
      coaches: current.coaches.filter((_, i) => i !== index),
    }))
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const codes = new Set<string>()
    for (const coach of draft.coaches) {
      const code = coach.code.trim().toUpperCase()
      if (!code) {
        setError("Every coach needs a code, like KA or KH.")
        return
      }
      if (codes.has(code)) {
        setError(`Coach code ${code} appears twice.`)
        return
      }
      codes.add(code)
      if (seatsFor(coach) > capacityFor(coach)) {
        setError(
          `Coach ${code} has ${seatsFor(coach)} seats but its layout only fits ${capacityFor(coach)}.`
        )
        return
      }
    }

    setPending(true)
    const body = {
      name: draft.name.trim(),
      nameBn: draft.nameBn.trim(),
      number: draft.number.trim(),
      isActive: draft.isActive,
      coaches: draft.coaches.map((coach) => ({
        code: coach.code.trim().toUpperCase(),
        class: coach.class,
        seatCount: Number(coach.seatCount),
        layout: { rows: Number(coach.rows), columns: Number(coach.columns) },
      })),
    }

    try {
      if (train) {
        await apiFetch(`/admin/trains/${train.id}`, { method: "PATCH", json: body })
      } else {
        await apiFetch("/admin/trains", { method: "POST", json: body })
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
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{train ? `Edit ${train.name}` : "Add a train"}</DialogTitle>
          <DialogDescription>
            Coaches define the seat map passengers see. Seats are numbered across the rows.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField id="train-name" label="Name" error={fieldErrors.name}>
              <Input
                id="train-name"
                value={draft.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="Subarna Express"
                className="h-10"
                required
              />
            </AdminField>
            <AdminField id="train-name-bn" label="Name in Bangla" error={fieldErrors.nameBn}>
              <Input
                id="train-name-bn"
                value={draft.nameBn}
                onChange={(event) => set("nameBn", event.target.value)}
                placeholder="সুবর্ণ এক্সপ্রেস"
                className="h-10"
              />
            </AdminField>
            <AdminField
              id="train-number"
              label="Train number"
              hint="The 3 to 5 digit number, like 702."
              error={fieldErrors.number}
            >
              <Input
                id="train-number"
                value={draft.number}
                onChange={(event) => set("number", event.target.value)}
                placeholder="702"
                inputMode="numeric"
                className="h-10 font-mono"
                required
              />
            </AdminField>
            <label className="mt-7 flex items-center gap-2.5 text-sm font-medium">
              <Checkbox
                checked={draft.isActive}
                onCheckedChange={(checked) => set("isActive", checked)}
              />
              In service
            </label>
          </div>

          <section aria-labelledby="coaches-heading" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 id="coaches-heading" className="font-signage text-base font-semibold">
                  Coaches
                </h3>
                <p className="text-xs text-muted-foreground">
                  {draft.coaches.length} coach{draft.coaches.length === 1 ? "" : "es"} ·{" "}
                  {totalSeats} seats
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addCoach}>
                <Plus /> Add coach
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              {draft.coaches.map((coach, index) => {
                const overCapacity = seatsFor(coach) > capacityFor(coach)
                return (
                  <div
                    key={index}
                    className="rounded-lg border border-border/70 bg-muted/20 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Coach {index + 1}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove coach ${index + 1}`}
                        disabled={draft.coaches.length === 1}
                        onClick={() => removeCoach(index)}
                      >
                        <X />
                      </Button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[5.5rem_1fr_5.5rem_5.5rem_5.5rem]">
                      <AdminField id={`coach-code-${index}`} label="Code">
                        <Input
                          id={`coach-code-${index}`}
                          value={coach.code}
                          onChange={(event) =>
                            updateCoach(index, { code: event.target.value.toUpperCase() })
                          }
                          placeholder="KA"
                          maxLength={10}
                          className="h-10 font-mono uppercase"
                          required
                        />
                      </AdminField>
                      <AdminField id={`coach-class-${index}`} label="Class">
                        <NativeSelect
                          id={`coach-class-${index}`}
                          value={coach.class}
                          onChange={(event) =>
                            updateCoach(index, { class: event.target.value as SeatClass })
                          }
                          className="w-full [&>select]:h-10"
                        >
                          {seatClasses.map((seatClass) => (
                            <NativeSelectOption key={seatClass.code} value={seatClass.code}>
                              {seatClass.name}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </AdminField>
                      <AdminField id={`coach-seats-${index}`} label="Seats">
                        <Input
                          id={`coach-seats-${index}`}
                          type="number"
                          min={1}
                          max={120}
                          value={coach.seatCount}
                          onChange={(event) => updateCoach(index, { seatCount: event.target.value })}
                          className="h-10"
                          required
                        />
                      </AdminField>
                      <AdminField id={`coach-rows-${index}`} label="Rows">
                        <Input
                          id={`coach-rows-${index}`}
                          type="number"
                          min={1}
                          max={30}
                          value={coach.rows}
                          onChange={(event) => updateCoach(index, { rows: event.target.value })}
                          className="h-10"
                          required
                        />
                      </AdminField>
                      <AdminField id={`coach-cols-${index}`} label="Columns">
                        <Input
                          id={`coach-cols-${index}`}
                          type="number"
                          min={1}
                          max={12}
                          value={coach.columns}
                          onChange={(event) => updateCoach(index, { columns: event.target.value })}
                          className="h-10"
                          required
                        />
                      </AdminField>
                    </div>

                    <p
                      className={cn(
                        "mt-2 text-xs",
                        overCapacity ? "font-medium text-signal" : "text-muted-foreground"
                      )}
                    >
                      Layout fits {capacityFor(coach)} seat{capacityFor(coach) === 1 ? "" : "s"} ·{" "}
                      {Math.max(0, capacityFor(coach) - seatsFor(coach))} empty
                    </p>
                  </div>
                )
              })}
            </div>

            {fieldErrors.coaches ? (
              <p className="text-sm text-signal">{fieldErrors.coaches}</p>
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
              {pending ? "Saving…" : train ? "Save changes" : "Add train"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
