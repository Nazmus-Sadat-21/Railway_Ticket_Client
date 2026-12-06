import type { LucideIcon } from "lucide-react"

/** A single number with a label, used across the three dashboards. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "coach",
}: {
  label: string
  value: React.ReactNode
  hint?: string
  icon?: LucideIcon
  tone?: "coach" | "mustard" | "signal" | "muted"
}) {
  const tones = {
    coach: "bg-coach/10 text-coach",
    mustard: "bg-mustard/25 text-ink",
    signal: "bg-signal/10 text-signal",
    muted: "bg-muted text-muted-foreground",
  } as const

  return (
    <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon ? (
          <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
            <Icon className="size-4" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-signage text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
