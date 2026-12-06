"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Camera, CircleCheck, CircleAlert } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Spinner } from "@/components/ui/spinner"
import { ApiError, apiFetch } from "@/lib/api"
import { cn } from "@/lib/utils"
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/validators"

type Status = "idle" | "uploading" | "done" | "error"

/**
 * Optional profile picture. The file goes to our API (/api/upload), which forwards it to ImgBB,
 * so the ImgBB key never reaches the browser. Reports the hosted URL through onChange.
 */
export function AvatarUpload({
  onChange,
  onBusyChange,
}: {
  onChange: (url: string | undefined) => void
  onBusyChange: (busy: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>("idle")
  const [message, setMessage] = useState<string | null>(null)

  // Free the local preview URL when it changes or the form unmounts.
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  function setBusy(busy: boolean) {
    onBusyChange(busy)
  }

  async function handleFile(file: File | undefined) {
    if (!file) return
    abortRef.current?.abort()

    if (!IMAGE_TYPES.includes(file.type)) {
      setStatus("error")
      setMessage("Choose a JPG, PNG or WebP image.")
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setStatus("error")
      setMessage("This image is larger than 2 MB. Choose a smaller one.")
      return
    }

    setPreview(URL.createObjectURL(file))
    setStatus("uploading")
    setMessage(null)
    onChange(undefined)
    setBusy(true)

    const controller = new AbortController()
    abortRef.current = controller
    const body = new FormData()
    body.append("image", file)

    try {
      const { url } = await apiFetch<{ url: string }>("/upload", { body, signal: controller.signal })
      onChange(url)
      setStatus("done")
    } catch (error) {
      if (controller.signal.aborted) return
      setStatus("error")
      setMessage(
        `${error instanceof ApiError ? error.message : "The upload didn't finish."} You can still create your account without a picture.`
      )
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  function remove() {
    abortRef.current?.abort()
    setBusy(false)
    setPreview(null)
    setStatus("idle")
    setMessage(null)
    onChange(undefined)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id="avatar-label" className="text-sm font-medium">
        Profile picture <span className="font-normal text-muted-foreground">(optional)</span>
      </span>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-labelledby="avatar-label"
          className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed border-input bg-muted text-muted-foreground transition-colors hover:border-coach hover:text-coach focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {preview ? (
            // A local blob: URL, so next/image isn't needed (and can't optimise it).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <Camera className="size-5" />
          )}
          <AnimatePresence>
            {status === "uploading" ? (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 grid place-items-center bg-black/45 text-white"
              >
                <Spinner className="size-5" />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </button>

        <div className="min-w-0 text-sm">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="font-semibold text-coach underline-offset-4 hover:underline"
            >
              {preview ? "Choose another" : "Choose an image"}
            </button>
            {preview || status === "error" ? (
              <button
                type="button"
                onClick={remove}
                className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Remove
              </button>
            ) : null}
          </div>
          <p
            aria-live="polite"
            className={cn(
              "mt-1 flex items-start gap-1.5",
              status === "error" ? "text-signal" : "text-muted-foreground"
            )}
          >
            {status === "uploading" ? "Uploading…" : null}
            {status === "done" ? (
              <>
                <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-coach" /> Picture uploaded.
              </>
            ) : null}
            {status === "error" ? (
              <>
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" /> {message}
              </>
            ) : null}
            {status === "idle" ? "JPG, PNG or WebP, up to 2 MB." : null}
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  )
}
