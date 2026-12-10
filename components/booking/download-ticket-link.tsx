import { Download } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { ticketPdfHref } from "@/lib/booking"
import { cn } from "@/lib/utils"

/**
 * Straight to the route handler that typesets the e-ticket, so the browser
 * saves the PDF with the filename the server sends in Content-Disposition.
 */
export function DownloadTicketLink({
  pnr,
  label = "Download ticket",
  iconOnly = false,
  className,
}: {
  pnr: string
  label?: string
  iconOnly?: boolean
  className?: string
}) {
  const description = `${label} for PNR ${pnr} as a PDF`

  return (
    <a
      href={ticketPdfHref(pnr)}
      download={`rail-jatri-ticket-${pnr}.pdf`}
      aria-label={iconOnly ? description : undefined}
      title={iconOnly ? description : undefined}
      className={cn(
        buttonVariants({
          variant: iconOnly ? "ghost" : "outline",
          size: iconOnly ? "icon" : "lg",
        }),
        className
      )}
    >
      <Download aria-hidden />
      {iconOnly ? null : label}
    </a>
  )
}
