import type { BookingDetail } from "@/lib/booking"
import { ServerApiError, serverApiFetch } from "@/lib/server-api"
import { getSession } from "@/lib/session"
import { buildTicketPdf } from "@/lib/ticket-pdf"

/** The PDF is generated per request, never cached. */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const PNR_PATTERN = /^[A-Z0-9]{4,16}$/

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ pnr: string }> }
) {
  const session = await getSession()
  if (!session) return problem("Sign in again to download this ticket.", 401)
  if (session.role !== "customer")
    return problem("Only passengers can download an e-ticket.", 403)

  const { pnr: rawPnr } = await params
  const pnr = decodeURIComponent(rawPnr).toUpperCase()
  if (!PNR_PATTERN.test(pnr)) return problem("That PNR is not valid.", 404)

  let booking: BookingDetail
  try {
    ;({ booking } = await serverApiFetch<{ booking: BookingDetail }>(
      `/bookings/${encodeURIComponent(pnr)}`
    ))
  } catch (error) {
    if (
      error instanceof ServerApiError &&
      (error.status === 404 || error.status === 403)
    ) {
      return problem("We could not find that booking on your account.", 404)
    }
    return problem(
      error instanceof Error
        ? error.message
        : "The booking server could not answer just now.",
      502
    )
  }

  if (booking.status !== "CONFIRMED") {
    return problem("An e-ticket is available once the booking is confirmed.", 409)
  }

  const pdf = await buildTicketPdf(booking)
  const filename = `rail-jatri-ticket-${booking.pnr}.pdf`

  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(pdf.byteLength),
      "Cache-Control": "no-store",
    },
  })
}

function problem(message: string, status: number) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}
