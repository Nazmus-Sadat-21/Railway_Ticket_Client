import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib"
import QRCode from "qrcode"

import type { BookingDetail, BookingSeat } from "@/lib/booking"
import { seatClassName } from "@/lib/data/classes"
import { site } from "@/lib/site"
import { DHAKA_TZ, formatDateLong } from "@/lib/time"

/**
 * The downloadable e-ticket. One A4 page holds the journey, a boarding-pass
 * stub with a scannable QR per passenger, and the fare/payment summary.
 *
 * pdf-lib's standard fonts are WinAnsi, so anything outside that range
 * (Bangla, the ৳ sign) is dropped before it reaches the page.
 */

const PAGE = { width: 595.28, height: 841.89 } // A4, points
const MARGIN = 40
const CONTENT = PAGE.width - MARGIN * 2
const GAP = 12

const HEADER_TOP = MARGIN
const HEADER_HEIGHT = 96
const JOURNEY_TOP = HEADER_TOP + HEADER_HEIGHT + 16
const JOURNEY_HEIGHT = 130
const TICKETS_TITLE = JOURNEY_TOP + JOURNEY_HEIGHT + 26
const STUBS_TOP = TICKETS_TITLE + 14
const FARE_HEIGHT = 104
const FOOTER_RULE = 788
const FOOTER_BASELINE = 799

const C = {
  coach: rgb(0x0b / 255, 0x5d / 255, 0x3b / 255),
  coachDeep: rgb(0x07 / 255, 0x3d / 255, 0x27 / 255),
  signal: rgb(0xd7 / 255, 0x26 / 255, 0x3d / 255),
  mustard: rgb(0xf2 / 255, 0xb3 / 255, 0x3d / 255),
  platform: rgb(0xf4 / 255, 0xf7 / 255, 0xf5 / 255),
  ink: rgb(0x10 / 255, 0x23 / 255, 0x1a / 255),
  muted: rgb(0x52 / 255, 0x66 / 255, 0x5b / 255),
  border: rgb(0xd3 / 255, 0xdf / 255, 0xd8 / 255),
  white: rgb(1, 1, 1),
}

type Fonts = { regular: PDFFont; bold: PDFFont; mono: PDFFont }

type PutOptions = {
  font?: PDFFont
  size?: number
  color?: ReturnType<typeof rgb>
  opacity?: number
  spacing?: number
  align?: "left" | "right" | "center"
}

const UNSUPPORTED = /[^\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018-\u201D\u2022\u2026\u20AC\u2122]/g

/** WinAnsi-safe text: keeps Latin, drops anything the standard fonts cannot draw. */
function sanitize(value: string) {
  return value
    .normalize("NFC")
    .replace(UNSUPPORTED, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function put(
  page: PDFPage,
  fonts: Fonts,
  value: string,
  x: number,
  top: number,
  options: PutOptions = {}
) {
  const font = options.font ?? fonts.regular
  const size = options.size ?? 9
  const text = sanitize(value)
  if (!text) return 0

  // pdf-lib measures glyphs only; tighten the alignment for letter-spaced labels.
  const width =
    font.widthOfTextAtSize(text, size) + (options.spacing ? options.spacing * (text.length - 1) : 0)
  const drawX =
    options.align === "right" ? x - width : options.align === "center" ? x - width / 2 : x

  const common = {
    y: PAGE.height - top,
    size,
    font,
    color: options.color ?? C.ink,
    opacity: options.opacity,
  }

  // Small caps-style labels: pdf-lib has no character spacing, so step per glyph.
  if (options.spacing) {
    let cursorX = drawX
    for (const char of text) {
      page.drawText(char, { ...common, x: cursorX })
      cursorX += font.widthOfTextAtSize(char, size) + options.spacing
    }
    return width
  }

  page.drawText(text, { ...common, x: drawX })
  return width
}

function fit(value: string, font: PDFFont, size: number, maxWidth: number) {
  const text = sanitize(value)
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text
  let cut = text
  while (cut.length > 0 && font.widthOfTextAtSize(`${cut}…`, size) > maxWidth) {
    cut = cut.slice(0, -1)
  }
  return `${cut.trimEnd()}…`
}

/** Shrinks the type before it truncates, so reference codes stay readable. */
function fitSize(value: string, font: PDFFont, size: number, minSize: number, maxWidth: number) {
  let current = size
  while (current > minSize && font.widthOfTextAtSize(sanitize(value), current) > maxWidth) {
    current -= 0.5
  }
  return { text: fit(value, font, current, maxWidth), size: current }
}

/** Greedy word wrap; anything past maxLines is dropped behind an ellipsis. */
function wrap(value: string, font: PDFFont, size: number, maxWidth: number, maxLines: number) {
  const words = sanitize(value).split(" ").filter(Boolean)
  const lines: string[] = []
  let current = ""

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate
      continue
    }
    if (current) lines.push(current)
    current = fit(word, font, size, maxWidth)
  }
  if (current) lines.push(current)
  if (lines.length <= maxLines) return lines

  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = fit(`${kept[maxLines - 1]} …`, font, size, maxWidth)
  return kept
}

function box(
  page: PDFPage,
  left: number,
  top: number,
  width: number,
  height: number,
  color: ReturnType<typeof rgb>,
  border?: { color: ReturnType<typeof rgb>; width?: number }
) {
  page.drawRectangle({
    x: left,
    y: PAGE.height - top - height,
    width,
    height,
    color,
    borderColor: border?.color,
    borderWidth: border ? (border.width ?? 1) : undefined,
  })
}

function roundedBox(
  page: PDFPage,
  left: number,
  top: number,
  width: number,
  height: number,
  radius: number,
  color: ReturnType<typeof rgb>,
  border?: { color: ReturnType<typeof rgb>; width?: number }
) {
  const r = Math.min(radius, width / 2, height / 2)
  const path = [
    `M ${r} 0`,
    `L ${width - r} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    "Z",
  ].join(" ")

  page.drawSvgPath(path, {
    x: left,
    y: PAGE.height - top,
    color,
    borderColor: border?.color,
    borderWidth: border ? (border.width ?? 1) : undefined,
  })
}

function rule(page: PDFPage, left: number, top: number, width: number, color = C.border) {
  page.drawLine({
    start: { x: left, y: PAGE.height - top },
    end: { x: left + width, y: PAGE.height - top },
    thickness: 1,
    color,
  })
}

function dashedRule(page: PDFPage, left: number, top: number, width: number) {
  page.drawLine({
    start: { x: left, y: PAGE.height - top },
    end: { x: left + width, y: PAGE.height - top },
    thickness: 1,
    color: C.border,
    dashArray: [3, 3],
  })
}

function dashedColumn(page: PDFPage, left: number, top: number, height: number) {
  page.drawLine({
    start: { x: left, y: PAGE.height - top },
    end: { x: left, y: PAGE.height - top - height },
    thickness: 1,
    color: C.border,
    dashArray: [2, 3],
  })
}

/** The front of a coach, drawn in a size × size box whose top-left is (left, top). */
function drawTrainGlyph(
  page: PDFPage,
  left: number,
  top: number,
  size: number,
  color: ReturnType<typeof rgb>,
  cutout: ReturnType<typeof rgb>
) {
  const unit = size / 24
  const x = (value: number) => left + value * unit
  const y = (value: number) => top + value * unit

  const block = (bx: number, by: number, bw: number, bh: number, fill: typeof color) => {
    page.drawRectangle({
      x: x(bx),
      y: PAGE.height - y(by + bh),
      width: bw * unit,
      height: bh * unit,
      color: fill,
    })
  }

  block(9, 1.5, 6, 2.5, color) // roof
  block(5, 3, 14, 14, color) // body
  block(8, 6, 8, 4.5, cutout) // windshield
  block(4.5, 16.4, 15, 1.8, color) // skirt
  block(7, 13.4, 2.6, 1.6, C.mustard) // headlight
  block(14.4, 13.4, 2.6, 1.6, C.mustard) // headlight
  block(7.4, 19, 2.6, 2.4, color) // wheel
  block(14, 19, 2.6, 2.4, color) // wheel
}

function formatStamp(iso: string) {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date)
}

/** "Tk 1,240" — the ৳ glyph is not in the PDF's standard fonts. */
function taka(amount: number) {
  const value = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(amount)
  return `Tk ${value}`
}

function stationLabel(station: { name: string; code: string } | null, fallback: string) {
  if (!station) return fallback
  return sanitize(station.name) || station.code
}

export async function buildTicketPdf(booking: BookingDetail): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const fonts: Fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    mono: await pdf.embedFont(StandardFonts.CourierBold),
  }

  const qrImages: PDFImage[] = await Promise.all(
    booking.seats.map(async (seat) => {
      const png = await QRCode.toBuffer(seat.qrToken ?? booking.pnr, {
        type: "png",
        width: 480,
        margin: 0,
        errorCorrectionLevel: "M",
        color: { dark: "#10231a", light: "#ffffff" },
      })
      return pdf.embedPng(png)
    })
  )

  // The route's stops carry the station names; the booking only stores indexes.
  // A segment can start mid-route, so match on the index before anything else.
  const stops = booking.route?.stops ?? []
  const stationFor = (idx: number | undefined, id: string | undefined, fallback: number) =>
    (idx === undefined ? undefined : stops.find((stop) => stop.idx === idx)) ??
    (id === undefined ? undefined : stops.find((stop) => stop.station?.id === id)) ??
    stops[fallback] ??
    null

  const from = stationFor(booking.from?.idx, booking.from?.stationId, 0)?.station ?? null
  const to =
    stationFor(booking.to?.idx, booking.to?.stationId, stops.length - 1)?.station ?? null

  // Two passengers get wide stubs; three or four share a 2 × 2 grid.
  const wide = booking.seats.length <= 2
  const perPage = wide ? 2 : 4
  const stubHeight = wide ? 124 : 112
  const stubWidth = wide ? CONTENT : (CONTENT - GAP) / 2

  const chunks: { seat: BookingSeat; index: number; qr: PDFImage }[][] = []
  booking.seats.forEach((seat, index) => {
    const pageIndex = Math.floor(index / perPage)
    chunks[pageIndex] ??= []
    chunks[pageIndex].push({ seat, index, qr: qrImages[index] })
  })
  if (chunks.length === 0) chunks.push([])

  chunks.forEach((stubs, pageIndex) => {
    const page = pdf.addPage([PAGE.width, PAGE.height])
    const total = chunks.length
    let cursor = STUBS_TOP

    if (pageIndex === 0) {
      drawHeader(page, fonts, booking)
      drawJourney(page, fonts, booking, from, to)
      put(page, fonts, "Passenger tickets", MARGIN, TICKETS_TITLE, {
        font: fonts.bold,
        size: 11,
        color: C.ink,
      })
      put(
        page,
        fonts,
        booking.seats.length > 1 ? "One QR per passenger" : "Scan the QR at the gate",
        MARGIN + CONTENT,
        TICKETS_TITLE,
        { size: 8, color: C.muted, align: "right" }
      )
    } else {
      roundedBox(page, MARGIN, MARGIN, CONTENT, 34, 12, C.coach)
      put(page, fonts, site.name, MARGIN + 16, MARGIN + 22, {
        font: fonts.bold,
        size: 11,
        color: C.white,
      })
      put(page, fonts, `E-ticket · PNR ${booking.pnr}`, MARGIN + CONTENT - 16, MARGIN + 22, {
        size: 8.5,
        color: C.white,
        opacity: 0.8,
        align: "right",
      })
      cursor = MARGIN + 34 + 26
    }

    stubs.forEach((stub, index) => {
      const column = wide ? 0 : index % 2
      const row = wide ? index : Math.floor(index / 2)
      const left = MARGIN + column * (stubWidth + GAP)
      const top = cursor + row * (stubHeight + GAP)
      drawStub(page, fonts, { booking, ...stub, left, top, width: stubWidth, height: stubHeight })
    })

    const rows = Math.max(1, Math.ceil(stubs.length / (wide ? 1 : 2)))
    cursor += rows * (stubHeight + GAP) - GAP

    if (pageIndex === total - 1) {
      cursor += 22
      cursor = drawFare(page, fonts, booking, cursor)
      drawTerms(page, fonts, cursor)
    }

    drawFooter(page, fonts, booking, pageIndex + 1, total)
  })

  pdf.setTitle(`${site.name} e-ticket ${booking.pnr}`)
  pdf.setAuthor(site.name)
  pdf.setCreator(site.name)
  pdf.setProducer(site.name)
  pdf.setSubject(`Train ticket ${booking.pnr} · ${booking.date}`)
  pdf.setCreationDate(new Date())

  return pdf.save()
}

function drawHeader(page: PDFPage, fonts: Fonts, booking: BookingDetail) {
  roundedBox(page, MARGIN, HEADER_TOP, CONTENT, HEADER_HEIGHT, 16, C.coach)
  box(page, MARGIN + 16, HEADER_TOP + HEADER_HEIGHT - 10, CONTENT - 32, 3, C.mustard)

  // Brand chip: same mark as the site, inverted to read on the green band.
  roundedBox(page, MARGIN + 18, HEADER_TOP + 20, 48, 48, 13, C.white)
  drawTrainGlyph(page, MARGIN + 29, HEADER_TOP + 30, 26, C.coach, C.white)

  put(page, fonts, site.name, MARGIN + 80, HEADER_TOP + 34, {
    font: fonts.bold,
    size: 19,
    color: C.white,
  })
  put(page, fonts, site.tagline, MARGIN + 80, HEADER_TOP + 50, {
    size: 9,
    color: C.white,
    opacity: 0.72,
  })
  put(page, fonts, `Booked ${formatStamp(booking.createdAt)}`, MARGIN + 80, HEADER_TOP + 66, {
    size: 8,
    color: C.white,
    opacity: 0.6,
  })

  const right = MARGIN + CONTENT - 20
  put(page, fonts, "E-TICKET · PNR", right, HEADER_TOP + 24, {
    font: fonts.bold,
    size: 7.5,
    color: C.white,
    opacity: 0.7,
    spacing: 2,
    align: "right",
  })
  put(page, fonts, booking.pnr, right, HEADER_TOP + 48, {
    font: fonts.mono,
    size: 17,
    color: C.white,
    align: "right",
  })

  const label = sanitize(booking.status === "CONFIRMED" ? "CONFIRMED" : booking.status)
  const labelWidth = fonts.bold.widthOfTextAtSize(label, 7.5) + 20
  roundedBox(page, right - labelWidth, HEADER_TOP + 58, labelWidth, 17, 8, C.mustard)
  put(page, fonts, label, right - labelWidth / 2, HEADER_TOP + 70, {
    font: fonts.bold,
    size: 7.5,
    color: C.ink,
    spacing: 0.6,
    align: "center",
  })
}

function drawJourney(
  page: PDFPage,
  fonts: Fonts,
  booking: BookingDetail,
  from: { name: string; code: string } | null,
  to: { name: string; code: string } | null
) {
  roundedBox(page, MARGIN, JOURNEY_TOP, CONTENT, JOURNEY_HEIGHT, 14, C.white, {
    color: C.border,
  })

  const inner = MARGIN + 18
  const right = MARGIN + CONTENT - 18

  put(page, fonts, "FROM", inner, JOURNEY_TOP + 22, {
    font: fonts.bold,
    size: 7,
    color: C.muted,
    spacing: 1.4,
  })
  put(page, fonts, booking.from?.departureTime ?? "--:--", inner, JOURNEY_TOP + 48, {
    font: fonts.bold,
    size: 24,
    color: C.ink,
  })
  put(page, fonts, fit(stationLabel(from, "Boarding station"), fonts.bold, 11, 150), inner, JOURNEY_TOP + 66, {
    font: fonts.bold,
    size: 11,
  })
  put(page, fonts, sanitize(from?.code ?? ""), inner, JOURNEY_TOP + 80, {
    size: 8,
    color: C.muted,
  })

  put(page, fonts, "TO", right, JOURNEY_TOP + 22, {
    font: fonts.bold,
    size: 7,
    color: C.muted,
    spacing: 1.4,
    align: "right",
  })
  put(page, fonts, booking.to?.arrivalTime ?? "--:--", right, JOURNEY_TOP + 48, {
    font: fonts.bold,
    size: 24,
    color: C.ink,
    align: "right",
  })
  put(
    page,
    fonts,
    fit(stationLabel(to, "Destination"), fonts.bold, 11, 150),
    right,
    JOURNEY_TOP + 66,
    { font: fonts.bold, size: 11, align: "right" }
  )
  put(page, fonts, sanitize(to?.code ?? ""), right, JOURNEY_TOP + 80, {
    size: 8,
    color: C.muted,
    align: "right",
  })

  const midLeft = inner + 178
  const midRight = right - 178
  const midCenter = (midLeft + midRight) / 2
  drawTrainGlyph(page, midCenter - 8, JOURNEY_TOP + 16, 16, C.coach, C.white)
  dashedRule(page, midLeft, JOURNEY_TOP + 46, midRight - midLeft)
  page.drawCircle({
    x: midLeft,
    y: PAGE.height - (JOURNEY_TOP + 46),
    size: 2.4,
    color: C.mustard,
  })
  page.drawCircle({
    x: midRight,
    y: PAGE.height - (JOURNEY_TOP + 46),
    size: 2.4,
    color: C.mustard,
  })
  put(
    page,
    fonts,
    fit(booking.train?.name ?? "Train", fonts.bold, 8.5, midRight - midLeft),
    midCenter,
    JOURNEY_TOP + 66,
    { font: fonts.bold, size: 8.5, color: C.muted, align: "center" }
  )

  dashedRule(page, inner, JOURNEY_TOP + 96, right - inner)

  const columns = [
    { label: "DATE", value: formatDateLong(booking.date) },
    {
      label: "TRAIN",
      value: [booking.train?.name, booking.train?.number].filter(Boolean).join(" · ") || "—",
    },
    { label: "ROUTE", value: booking.route?.name ?? "—" },
  ]
  const columnWidth = (right - inner) / columns.length

  columns.forEach((column, index) => {
    const x = inner + index * columnWidth
    put(page, fonts, column.label, x, JOURNEY_TOP + 112, {
      font: fonts.bold,
      size: 7,
      color: C.muted,
      spacing: 1.2,
    })
    put(page, fonts, fit(column.value, fonts.bold, 9.5, columnWidth - 14), x, JOURNEY_TOP + 124, {
      font: fonts.bold,
      size: 9.5,
    })
  })
}

function drawStub(
  page: PDFPage,
  fonts: Fonts,
  {
    booking,
    seat,
    index,
    qr,
    left,
    top,
    width,
    height,
  }: {
    booking: BookingDetail
    seat: BookingSeat
    index: number
    qr: PDFImage
    left: number
    top: number
    width: number
    height: number
  }
) {
  const wide = width > 300
  roundedBox(page, left, top, width, height, 12, C.white, { color: C.border })

  const qrSize = wide ? 82 : 66
  const qrLeft = left + (wide ? 16 : 14)
  const qrTop = top + (wide ? 18 : 14)
  box(page, qrLeft - 3, qrTop - 3, qrSize + 6, qrSize + 6, C.white, { color: C.border })
  page.drawImage(qr, { x: qrLeft, y: PAGE.height - qrTop - qrSize, width: qrSize, height: qrSize })

  put(page, fonts, "SCAN AT GATE", qrLeft + qrSize / 2, qrTop + qrSize + 16, {
    font: fonts.bold,
    size: 6.5,
    color: C.muted,
    spacing: 1.2,
    align: "center",
  })

  const perfX = qrLeft + qrSize + 14
  dashedColumn(page, perfX, top + 12, height - 24)

  const nameX = perfX + 14
  const nameWidth = left + width - 14 - nameX
  // A name typed in Bangla cannot be drawn with the standard fonts; keep the stub readable.
  const passenger = sanitize(seat.passengerName) || `Passenger ${index + 1}`

  if (wide) {
    put(page, fonts, `${seat.coachCode}-${seat.seatNo}`, nameX, top + 34, {
      font: fonts.bold,
      size: 18,
      color: C.ink,
    })
    put(page, fonts, seatClassName(seat.class), nameX, top + 48, {
      size: 9,
      color: C.muted,
    })

    put(page, fonts, "PASSENGER", nameX, top + 72, {
      font: fonts.bold,
      size: 6.5,
      color: C.muted,
      spacing: 1.2,
    })
    put(page, fonts, fit(passenger, fonts.bold, 11.5, nameWidth), nameX, top + 86, {
      font: fonts.bold,
      size: 11.5,
    })
    put(page, fonts, sanitize(seat.passengerPhone), nameX, top + 100, {
      size: 8.5,
      color: C.muted,
    })

    const metaRight = left + width - 14
    put(page, fonts, "TICKET", metaRight, top + 30, {
      font: fonts.bold,
      size: 6.5,
      color: C.muted,
      spacing: 1.2,
      align: "right",
    })
    put(page, fonts, booking.pnr, metaRight, top + 43, {
      font: fonts.mono,
      size: 10,
      align: "right",
    })
    put(page, fonts, `${index + 1} of ${booking.seats.length}`, metaRight, top + 58, {
      size: 8.5,
      color: C.muted,
      align: "right",
    })
    put(
      page,
      fonts,
      seat.used ? `Checked in ${formatStamp(seat.usedAt ?? "")}` : "Not yet scanned",
      metaRight,
      top + 76,
      { size: 8, color: seat.used ? C.coach : C.muted, align: "right" }
    )
    put(page, fonts, formatDateLong(booking.date), metaRight, top + 90, {
      size: 8,
      color: C.muted,
      align: "right",
    })
    return
  }

  put(page, fonts, fit(passenger, fonts.bold, 10.5, nameWidth), nameX, top + 30, {
    font: fonts.bold,
    size: 10.5,
  })
  put(page, fonts, `${seat.coachCode}-${seat.seatNo}`, nameX, top + 52, {
    font: fonts.bold,
    size: 13,
  })
  put(page, fonts, seatClassName(seat.class), nameX, top + 66, {
    size: 8,
    color: C.muted,
  })
  put(page, fonts, sanitize(seat.passengerPhone), nameX, top + 82, {
    size: 8,
    color: C.muted,
  })
  put(page, fonts, `${booking.pnr} · ${index + 1}/${booking.seats.length}`, nameX, top + 100, {
    font: fonts.mono,
    size: 7,
    color: C.muted,
  })
}

function drawFare(page: PDFPage, fonts: Fonts, booking: BookingDetail, top: number) {
  roundedBox(page, MARGIN, top, CONTENT, FARE_HEIGHT, 14, C.white, { color: C.border })

  const left = MARGIN + 18
  const middle = MARGIN + CONTENT / 2
  const right = middle + 18
  const rightEdge = MARGIN + CONTENT - 18

  put(page, fonts, "FARE", left, top + 22, {
    font: fonts.bold,
    size: 7,
    color: C.muted,
    spacing: 1.4,
  })
  put(page, fonts, "PAYMENT", right, top + 22, {
    font: fonts.bold,
    size: 7,
    color: C.muted,
    spacing: 1.4,
  })
  dashedColumn(page, middle, top + 16, FARE_HEIGHT - 32)

  const fare = booking.farePerSeat * booking.seats.length
  const rows: { label: string; value: string; strong?: boolean }[] = [
    { label: `Fare · ${taka(booking.farePerSeat)} × ${booking.seats.length}`, value: taka(fare) },
  ]
  if (booking.serviceCharge > 0) {
    rows.push({ label: "Service charge", value: taka(booking.serviceCharge) })
  }
  rows.push({ label: "Total paid", value: taka(booking.totalAmount), strong: true })

  rows.forEach((row, index) => {
    const y = top + 42 + index * 18
    if (row.strong) {
      rule(page, left, y - 13, middle - left - 18, C.border)
    }
    put(page, fonts, row.label, left, y, {
      size: row.strong ? 9.5 : 9,
      font: row.strong ? fonts.bold : fonts.regular,
      color: row.strong ? C.ink : C.muted,
    })
    put(page, fonts, row.value, middle - 18, y, {
      size: row.strong ? 11 : 9.5,
      font: fonts.bold,
      color: row.strong ? C.coach : C.ink,
      align: "right",
    })
  })

    const payment = booking.payment
  const providerNames: Record<string, string> = { bkash: "bKash", nagad: "Nagad", mock: "Mock", sslcommerz: "SSLCommerz", stripe: "Stripe", cash: "Cash" }
  const provider = payment ? (providerNames[payment.provider] ?? payment.provider.replace(/^./, (c) => c.toUpperCase())) : null
  const paymentRows: { label: string; value: string }[] = [
    {
      label: "Method",
      value: payment && provider ? `${provider} · ${payment.status}` : "Not paid",
    },
    { label: "Transaction", value: payment?.transactionId ?? "—" },
    { label: "Channel", value: booking.channel === "COUNTER" ? "Counter sale" : "Online" },
  ]

  paymentRows.forEach((row, index) => {
    const y = top + 42 + index * 18
    put(page, fonts, row.label, right, y, { size: 9, color: C.muted })
    const value = fitSize(row.value, fonts.bold, 9, 6.5, rightEdge - right - 70)
    put(page, fonts, value.text, rightEdge, y, {
      font: fonts.bold,
      size: value.size,
      align: "right",
    })
  })

  return top + FARE_HEIGHT
}

function drawTerms(page: PDFPage, fonts: Fonts, top: number) {
  const lines = [
    "Carry this ticket (printed or on your phone) and the photo ID used at booking. One QR code is valid for one passenger and one journey.",
    `Questions? ${site.supportEmail} · ${site.supportPhone}. ${site.name} · ${site.tagline}.`,
  ]

  let cursor = top + 22
  for (const line of lines) {
    wrap(line, fonts.regular, 7.4, CONTENT, 2).forEach((wrapped) => {
      put(page, fonts, wrapped, MARGIN, cursor, { size: 7.4, color: C.muted })
      cursor += 10
    })
  }
}

function drawFooter(page: PDFPage, fonts: Fonts, booking: BookingDetail, index: number, total: number) {
  rule(page, MARGIN, FOOTER_RULE, CONTENT)
  put(page, fonts, `PNR ${booking.pnr} · ${site.name}`, MARGIN, FOOTER_BASELINE, {
    size: 7.5,
    color: C.muted,
  })
  put(page, fonts, `Generated ${formatStamp(new Date().toISOString())}`, MARGIN + CONTENT / 2, FOOTER_BASELINE, {
    size: 7.5,
    color: C.muted,
    align: "center",
  })
  put(page, fonts, `Page ${index} of ${total}`, MARGIN + CONTENT - 0.5, FOOTER_BASELINE, {
    size: 7.5,
    color: C.muted,
    align: "right",
  })
}
