import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STYLES: Record<string, { label: string; className: string }> = {
  CONFIRMED: { label: "Confirmed", className: "bg-coach/12 text-coach" },
  PAID: { label: "Paid", className: "bg-coach/12 text-coach" },
  PENDING: { label: "Awaiting payment", className: "bg-mustard/25 text-ink" },
  FAILED: { label: "Failed", className: "bg-signal/10 text-signal" },
  CANCELLED: { label: "Cancelled", className: "bg-signal/10 text-signal" },
  REFUNDED: { label: "Refunded", className: "bg-signal/10 text-signal" },
  EXPIRED: { label: "Expired", className: "bg-muted text-muted-foreground" },
  SCHEDULED: { label: "Scheduled", className: "bg-coach/10 text-coach" },
  ON_TIME: { label: "On time", className: "bg-coach/12 text-coach" },
  DELAYED: { label: "Delayed", className: "bg-mustard/25 text-ink" },
  DEPARTED: { label: "Departed", className: "bg-secondary text-secondary-foreground" },
  ARRIVED: { label: "Arrived", className: "bg-secondary text-secondary-foreground" },
}

/** Booking and trip statuses with the same wording everywhere. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STYLES[status] ?? {
    label: status.charAt(0) + status.slice(1).toLowerCase(),
    className: "bg-muted text-muted-foreground",
  }
  return (
    <Badge variant="outline" className={cn("border-transparent", style.className, className)}>
      {style.label}
    </Badge>
  )
}
