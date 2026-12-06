"use client"

import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"

import { cn } from "@/lib/utils"

type AuthFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  id: string
  label: string
  hint?: string
  error?: string
  /** Fixed text before the input, e.g. "+88". */
  prefix?: string
  /** Adds a show/hide button for password inputs. */
  revealable?: boolean
}

/** Label, input, then the error if there is one, otherwise the hint. */
export function AuthField({
  id,
  label,
  hint,
  error,
  prefix,
  revealable,
  type = "text",
  className,
  ...inputProps
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false)
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-11 items-center rounded-lg border bg-card transition-colors focus-within:ring-3",
          error
            ? "border-signal focus-within:ring-signal/20"
            : "border-input focus-within:border-coach focus-within:ring-ring/25"
        )}
      >
        {prefix ? (
          <span className="flex h-full items-center border-r border-input px-3 text-sm font-medium text-muted-foreground tabular-nums">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          type={revealable && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-full w-full min-w-0 bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground/70"
          {...inputProps}
        />
        {revealable ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="grid h-full place-items-center px-3 text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
          >
            {revealed ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-signal">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
