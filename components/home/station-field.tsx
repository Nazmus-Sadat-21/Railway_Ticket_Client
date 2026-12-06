"use client"

import { Combobox } from "@base-ui/react"
import { MapPin } from "lucide-react"

import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import type { StationOption } from "@/lib/trips"
import { cn } from "@/lib/utils"

function matches(station: StationOption, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    station.name.toLowerCase().includes(q) ||
    station.city.toLowerCase().includes(q) ||
    station.code.toLowerCase().startsWith(q) ||
    station.nameBn.includes(query.trim())
  )
}

type StationFieldProps = {
  id: string
  label: string
  stations: StationOption[]
  value: StationOption | null
  onChange: (station: StationOption | null) => void
  invalid?: boolean
  className?: string
}

export function StationField({
  id,
  label,
  stations,
  value,
  onChange,
  invalid,
  className,
}: StationFieldProps) {
  return (
    <Combobox.Root
      items={stations}
      value={value}
      onValueChange={(next) => onChange((next as StationOption | null) ?? null)}
      itemToStringLabel={(s: StationOption) => s.name}
      isItemEqualToValue={(a: StationOption, b: StationOption) => a.code === b.code}
      filter={(s: StationOption, q: string) => matches(s, q)}
      autoHighlight
    >
      <div className={cn("relative flex min-w-0 flex-col px-5 py-4", className)}>
        <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
        <Combobox.Input
          id={id}
          placeholder="Choose a station"
          aria-invalid={invalid || undefined}
          className="font-signage mt-1 w-full min-w-0 truncate bg-transparent text-[1.6rem] leading-tight font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground/70 focus-visible:underline focus-visible:decoration-coach/40 focus-visible:decoration-2 focus-visible:underline-offset-4 aria-invalid:placeholder:text-signal"
        />
        <span className="mt-0.5 flex h-5 items-center gap-2 truncate text-sm text-muted-foreground">
          {value ? (
            <>
              {value.nameBn}
              <span className="rounded bg-muted px-1 text-[0.7rem] font-semibold tabular-nums">
                {value.code}
              </span>
            </>
          ) : (
            "Type a city or station code"
          )}
        </span>
      </div>

      <ComboboxContent className="min-w-72">
        <ComboboxEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">
          No station by that name. Try the city, for example Sylhet.
        </ComboboxEmpty>
        <ComboboxList>
          {(station: StationOption) => (
            <ComboboxItem key={station.code} value={station} className="gap-3 py-2">
              <MapPin className="text-coach" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{station.name}</span>
                <span className="truncate text-xs text-muted-foreground">{station.nameBn}</span>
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
