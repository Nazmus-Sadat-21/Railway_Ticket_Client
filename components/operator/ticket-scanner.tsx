"use client"

import {
  Camera,
  CameraOff,
  CircleAlert,
  CircleCheckBig,
  History,
  Keyboard,
  ScanLine,
  X,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ApiError, apiFetch } from "@/lib/api"
import { seatClassName } from "@/lib/data/classes"
import type { CheckedInTicket, TicketCheckResponse } from "@/lib/operator"
import { DHAKA_TZ, formatDateLong } from "@/lib/time"
import { cn } from "@/lib/utils"

type BarcodeResult = { rawValue: string }
type BarcodeDetectorInstance = {
  detect(source: CanvasImageSource): Promise<BarcodeResult[]>
}
type BarcodeDetectorConstructor = new (options?: {
  formats?: string[]
}) => BarcodeDetectorInstance

function barcodeDetector() {
  if (typeof window === "undefined") return null
  return (
    (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector ?? null
  )
}

type ScanResult =
  | { ok: true; ticket: CheckedInTicket }
  | { ok: false; message: string }

type HistoryEntry = {
  id: number
  at: string
  ok: boolean
  title: string
  detail: string
}

const TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TZ,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
})

export function TicketScanner() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const pendingRef = useRef(false)
  const lastValueRef = useRef<string | null>(null)
  const historyId = useRef(0)

  const [cameraState, setCameraState] = useState<"idle" | "starting" | "running">("idle")
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manual, setManual] = useState("")
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  const remember = useCallback(
    (entry: Omit<HistoryEntry, "id" | "at"> & { at?: string }) => {
      historyId.current += 1
      setHistory((current) =>
        [
          {
            id: historyId.current,
            at: entry.at ?? new Date().toISOString(),
            ok: entry.ok,
            title: entry.title,
            detail: entry.detail,
          },
          ...current,
        ].slice(0, 8)
      )
    },
    []
  )

  const validate = useCallback(
    async (raw: string) => {
      const qr = raw.trim()
      if (!qr || pendingRef.current) return

      pendingRef.current = true
      setPending(true)
      try {
        const data = await apiFetch<TicketCheckResponse>("/operator/tickets/validate", {
          method: "POST",
          json: { qr },
        })
        setResult({ ok: true, ticket: data.ticket })
        remember({
          ok: true,
          title: `${data.ticket.pnr} · ${data.ticket.passengerName}`,
          detail: `${data.ticket.coachCode}-${data.ticket.seatNo} · ${seatClassName(data.ticket.class)}`,
        })
      } catch (caught) {
        const message =
          caught instanceof ApiError ? caught.message : "That didn't work. Try again."
        setResult({ ok: false, message })
        remember({ ok: false, title: "Ticket rejected", detail: message })
      } finally {
        pendingRef.current = false
        setPending(false)
      }
    },
    [remember]
  )

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraState("idle")
  }

  async function startCamera() {
    setCameraError(null)
    if (!barcodeDetector()) {
      setCameraError(
        "This browser cannot scan QR codes with the camera. Paste the ticket code below instead."
      )
      return
    }

    setCameraState("starting")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      })
      streamRef.current = stream
      setCameraState("running")
    } catch {
      streamRef.current = null
      setCameraState("idle")
      setCameraError(
        "Camera access was blocked. Allow the camera in your browser settings, or paste the ticket code below."
      )
    }
  }

  // Show the camera feed once permission has been granted.
  useEffect(() => {
    if (cameraState !== "running") return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    void video.play().catch(() => {
      // The browser may refuse autoplay until the next tap; the track is still live.
    })
    return () => {
      video.srcObject = null
    }
  }, [cameraState])

  // Read frames a little slower than real time; a QR code stays in view for long enough.
  useEffect(() => {
    if (cameraState !== "running") return
    const Detector = barcodeDetector()
    if (!Detector) return

    let detector: BarcodeDetectorInstance
    try {
      detector = new Detector({ formats: ["qr_code"] })
    } catch {
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout>

    async function readFrame() {
      if (cancelled) return
      const video = videoRef.current
      if (video && video.readyState >= 2 && !pendingRef.current) {
        try {
          const codes = await detector.detect(video)
          const raw = codes[0]?.rawValue
          if (raw && raw !== lastValueRef.current) {
            lastValueRef.current = raw
            void validate(raw)
          }
        } catch {
          // Some frames cannot be decoded; the next one probably can.
        }
      }
      if (!cancelled) timer = setTimeout(readFrame, 450)
    }

    void readFrame()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [cameraState, validate])

  // Never leave the camera light on after leaving the page.
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  function submitManual(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = manual.trim()
    if (!value) return
    lastValueRef.current = value
    setManual("")
    void validate(value)
  }

  function readyForNext() {
    lastValueRef.current = null
    setResult(null)
    setManual("")
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <section
          aria-labelledby="camera-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="camera-heading" className="flex items-center gap-2 font-signage text-lg font-semibold">
              <Camera className="size-5 text-coach" /> Scan with camera
            </h2>
            <div className="flex items-center gap-2">
              {cameraState === "running" ? (
                <Badge variant="outline" className="border-transparent bg-coach/12 text-coach">
                  Live
                </Badge>
              ) : null}
              {cameraState === "running" ? (
                <Button type="button" variant="outline" size="sm" onClick={stopCamera}>
                  <CameraOff /> Stop camera
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={startCamera}
                  disabled={cameraState === "starting"}
                >
                  {cameraState === "starting" ? (
                    <Spinner className="size-4" />
                  ) : (
                    <Camera />
                  )}
                  {cameraState === "starting" ? "Starting…" : "Start camera"}
                </Button>
              )}
            </div>
          </div>

          <div className="relative mt-4 overflow-hidden rounded-xl bg-ink">
            <video
              ref={videoRef}
              muted
              playsInline
              aria-label="Camera preview for ticket QR codes"
              className={cn(
                "aspect-video w-full object-cover",
                cameraState !== "running" && "opacity-0"
              )}
            />
            {cameraState !== "running" ? (
              <div className="absolute inset-0 grid place-items-center px-6 text-center text-white/80">
                <div>
                  <ScanLine className="mx-auto size-10" />
                  <p className="mt-3 text-sm font-medium">
                    {cameraState === "starting"
                      ? "Waiting for camera permission…"
                      : "Point the rear camera at a ticket QR code."}
                  </p>
                  <p className="mt-1 text-xs text-white/60">
                    Nothing is uploaded; the scan is checked against the API.
                  </p>
                </div>
              </div>
            ) : (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <div className="h-40 w-40 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
              </div>
            )}
            {pending ? (
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/55 px-4 py-2 text-sm text-white">
                <Spinner className="size-4" /> Checking ticket…
              </div>
            ) : null}
          </div>

          {cameraError ? (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-mustard/50 bg-mustard/15 px-3 py-2 text-sm">
              <CircleAlert className="mt-0.5 size-4 shrink-0" /> {cameraError}
            </p>
          ) : null}
        </section>

        <section
          aria-labelledby="manual-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"
        >
          <h2
            id="manual-heading"
            className="flex items-center gap-2 font-signage text-lg font-semibold"
          >
            <Keyboard className="size-5 text-coach" /> Paste a ticket code
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            If the camera is not available, paste the code the passenger shows in their ticket.
          </p>
          <form onSubmit={submitManual} className="mt-4 flex flex-col gap-3">
            <Textarea
              value={manual}
              onChange={(event) => setManual(event.target.value)}
              placeholder="Paste the long QR code here…"
              rows={3}
              className="font-mono text-xs"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" disabled={pending || !manual.trim()} className="self-start">
              {pending ? <Spinner className="size-4" /> : <ScanLine />}
              {pending ? "Checking…" : "Check ticket"}
            </Button>
          </form>
        </section>
      </div>

      <div className="flex flex-col gap-5">
        <section aria-label="Latest scan result" aria-live="polite">
          {result?.ok ? (
            <div className="rounded-xl border border-coach/30 bg-coach/5 p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-coach">
                  <CircleCheckBig className="size-5" /> Ticket accepted
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Clear result and scan the next ticket"
                  onClick={readyForNext}
                >
                  <X />
                </Button>
              </div>

              <dl className="mt-4 flex flex-col gap-2.5 text-sm">
                <ResultRow label="Passenger" value={result.ticket.passengerName} />
                <ResultRow label="PNR" value={result.ticket.pnr} mono />
                <ResultRow
                  label="Seat"
                  value={`${result.ticket.coachCode}-${result.ticket.seatNo} · ${seatClassName(result.ticket.class)}`}
                />
                <ResultRow
                  label="Train"
                  value={
                    result.ticket.train
                      ? `${result.ticket.train.name} (${result.ticket.train.number})`
                      : "—"
                  }
                />
                <ResultRow
                  label="Journey"
                  value={`${result.ticket.from?.name ?? "—"} → ${result.ticket.to?.name ?? "—"}`}
                />
                <ResultRow label="Date" value={formatDateLong(result.ticket.date)} />
                <ResultRow
                  label="Checked in"
                  value={TIME_FORMAT.format(new Date(result.ticket.usedAt))}
                />
              </dl>

              <Button type="button" className="mt-5 w-full" onClick={readyForNext}>
                Ready for the next passenger
              </Button>
            </div>
          ) : result && !result.ok ? (
            <div className="rounded-xl border border-signal/30 bg-signal/5 p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-signal">
                  <CircleAlert className="size-5" /> Ticket rejected
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Clear result"
                  onClick={readyForNext}
                >
                  <X />
                </Button>
              </div>
              <p className="mt-3 text-sm">{result.message}</p>
              <Button type="button" variant="outline" className="mt-4 w-full" onClick={readyForNext}>
                Try another ticket
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-input bg-card px-5 py-10 text-center">
              <ScanLine className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 font-medium">No ticket scanned yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                The passenger&apos;s name, seat and journey appear here after a valid scan.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="history-heading" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 id="history-heading" className="flex items-center gap-2 text-sm font-semibold">
            <History className="size-4 text-muted-foreground" /> This session
          </h2>
          {history.length ? (
            <ul className="mt-3 flex flex-col divide-y divide-border/70 text-sm">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                  {entry.ok ? (
                    <CircleCheckBig className="mt-0.5 size-4 shrink-0 text-coach" />
                  ) : (
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-signal" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{entry.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{entry.detail}</p>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {TIME_FORMAT.format(new Date(entry.at))}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Scans made during this visit are listed here, newest first.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}

function ResultRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn("text-right font-medium", mono && "font-mono text-xs")}>{value}</dd>
    </div>
  )
}
