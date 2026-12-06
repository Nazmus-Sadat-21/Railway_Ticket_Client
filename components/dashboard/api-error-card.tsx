import { AlertTriangle } from "lucide-react"

/** Shown when a dashboard request fails, usually because the API is not running yet. */
export function ApiErrorCard({
  title = "This page could not load",
  message,
}: {
  title?: string
  message: string
}) {
  return (
    <div className="rounded-xl border border-signal/25 bg-signal/5 p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-signal" />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  )
}
