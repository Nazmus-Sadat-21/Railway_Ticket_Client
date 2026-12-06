"use client"

import { Combobox } from "@base-ui/react"
import { MapPin, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState } from "react"

import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { seatClasses } from "@/lib/data/classes"
import type { PublicStation } from "@/lib/trips"
import { cn } from "@/lib/utils"

function matches(station: PublicStation, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    station.name.toLowerCase().includes(q) ||
    station.city.toLowerCase().includes(q) ||
    station.code.toLowerCase().startsWith(q) ||
    station.nameBn.includes(query.trim())
  )
}

export type SearchFormValues = {
  from: PublicStation | null
  to: PublicStation | null
  date: string
  /** "" means any class. */
  seatClass: string
}

/**
 * The editable search bar on the results page. It mirrors the query string:
 * the page remounts it with a new key whenever the search parameters change.
 */
export function SearchForm({
  stations,
  initial,
  today,
  lastDay,
  className,
}: {
  stations: PublicStation[]
  initial: SearchFormValues
  today: string
  lastDay: string
  className?: string
}) {
  const router = useRouter()
  const ids = useId()
  const [from, setFrom] = useState<PublicStation | null>(initial.from)
  const [to, setTo] = useState<PublicStation | null>(initial.to)
  const [date, setDate] = useState(initial.date || today)
  const [seatClass, setSeatClass] = useState(initial.seatClass)
  const [error, setError] = useState<string | null>(null)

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
    if (!date) {
      setError("Choose a travel date.")
      return
    }
    if (date < today || date > lastDay) {
      setError(`Tickets open for journeys between ${today} and ${lastDay}.`)
      return
    }

    setError(null)
    const params = new URLSearchParams({ from: from.code, to: to.code, date })
    if (seatClass) params.set("class", seatClass)
    router.push(`/search?${params.toString()}`)
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label="Change this search"
      className={cn(
        "grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10",
        "sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_10rem_9.5rem_auto] lg:items-end",
        className
      )}
    >
      <StationPicker
        id={`${ids}-from`}
        label="From"
        stations={stations}
        value={from}
        onChange={(station) => {
          setFrom(station)
          setError(null)
        }}
      />
      <StationPicker
        id={`${ids}-to`}
        label="To"
        stations={stations}
        value={to}
        onChange={(station) => {
          setTo(station)
          setError(null)
        }}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-date`} className="text-xs font-medium text-muted-foreground">
          Travel date
        </label>
        <Input
          id={`${ids}-date`}
          type="date"
          value={date}
          min={today}
          max={lastDay}
          onChange={(event) => setDate(event.target.value)}
          className="h-11"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-class`} className="text-xs font-medium text-muted-foreground">
          Class
        </label>
        <NativeSelect
          id={`${ids}-class`}
          value={seatClass}
          onChange={(event) => setSeatClass(event.target.value)}
          className="w-full [&>select]:h-11"
        >
          <NativeSelectOption value="">Any class</NativeSelectOption>
          {seatClasses.map((seatClassOption) => (
            <NativeSelectOption key={seatClassOption.code} value={seatClassOption.code}>
              {seatClassOption.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <Button type="submit" className="h-11">
        <Search /> Search
      </Button>

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-signal px-3 py-2 text-sm font-medium text-white sm:col-span-2 lg:col-span-5"
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}

function StationPicker({
  id,
  label,
  stations,
  value,
  onChange,
}: {
  id: string
  label: string
  stations: PublicStation[]
  value: PublicStation | null
  onChange: (station: PublicStation | null) => void
}) {
  return (
    <Combobox.Root
      items={stations}
      value={value}
      onValueChange={(next) => onChange((next as PublicStation | null) ?? null)}
      itemToStringLabel={(station: PublicStation) => station.name}
      isItemEqualToValue={(a: PublicStation, b: PublicStation) => a.code === b.code}
      filter={(station: PublicStation, query: string) => matches(station, query)}
      autoHighlight
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
        <Combobox.Input
          id={id}
          placeholder="Station, city or code"
          className="h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      <ComboboxContent className="min-w-72">
        <ComboboxEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">
          No station by that name. Try the city, for example Sylhet.
        </ComboboxEmpty>
        <ComboboxList>
          {(station: PublicStation) => (
            <ComboboxItem key={station.code} value={station} className="gap-3 py-2">
              <MapPin className="text-coach" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{station.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {station.city} · {station.nameBn}
                </span>
              </span>
              <span className="mr-1 rounded bg-muted px-1.5 py-0.5 text-[0.7rem] font-semibold text-muted-foreground tabular-nums">
                {station.code}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox.Root>
  )
}
