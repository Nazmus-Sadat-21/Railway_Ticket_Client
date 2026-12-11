"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Camera, CircleAlert, CircleCheck, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthField } from "@/components/auth/auth-field"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { UserAvatar } from "@/components/site/user-menu"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, apiFetch } from "@/lib/api"
import type { Role } from "@/lib/roles"
import { IMAGE_TYPES, MAX_IMAGE_BYTES, phoneRules, usernameRules } from "@/lib/validators"

const detailsSchema = z.object({ username: usernameRules, phone: phoneRules })
type DetailsInput = z.input<typeof detailsSchema>
type DetailsValues = z.output<typeof detailsSchema>

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Use 72 characters or fewer."),
    confirmPassword: z.string().min(1, "Enter the new password again."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "The new passwords don't match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a password you haven't used on this account.",
    path: ["newPassword"],
  })
type PasswordValues = z.infer<typeof passwordSchema>

function SavedNote({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p
      role="status"
      className="rounded-lg border border-coach/25 bg-coach/5 px-3.5 py-3 text-sm text-coach"
    >
      {message}
    </p>
  )
}

type PhotoStatus = "idle" | "uploading" | "saving" | "done" | "error"

/** Profile photo picker + upload. Saves the hosted URL to /me immediately. */
export function ProfilePhotoForm({
  username,
  role,
  image,
}: {
  username: string
  role: Role
  image?: string
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [status, setStatus] = useState<PhotoStatus>("idle")
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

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

    const local = URL.createObjectURL(file)
    setPreview(local)
    setStatus("uploading")
    setMessage(null)

    const controller = new AbortController()
    abortRef.current = controller
    const body = new FormData()
    body.append("image", file)

    try {
      const { url } = await apiFetch<{ url: string }>("/upload", { body, signal: controller.signal })
      setStatus("saving")
      await apiFetch("/me", { method: "PATCH", json: { image: url }, signal: controller.signal })
      setStatus("done")
      setMessage("Profile photo updated.")
      router.refresh()
    } catch (error) {
      if (controller.signal.aborted) return
      setStatus("error")
      setMessage(error instanceof ApiError ? error.message : "The photo couldn't be updated. Try again.")
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  async function removePhoto() {
    if (!image && !preview) return
    abortRef.current?.abort()
    setStatus("saving")
    setMessage(null)
    try {
      await apiFetch("/me", { method: "PATCH", json: { image: null } })
      if (preview) URL.revokeObjectURL(preview)
      setPreview(null)
      setStatus("done")
      setMessage("Profile photo removed.")
      router.refresh()
    } catch (error) {
      setStatus("error")
      setMessage(error instanceof ApiError ? error.message : "Couldn't remove the photo. Try again.")
    }
  }

  const busy = status === "uploading" || status === "saving"
  const shownImage = preview ?? image

  return (
    <div className="flex items-center gap-4 sm:flex-col sm:items-start">
      <div className="relative">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-label="Change profile photo"
          className="group relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-foreground/10 transition focus-visible:ring-2 focus-visible:ring-coach focus-visible:outline-none disabled:cursor-not-allowed"
        >
          <UserAvatar
            user={{ username, role, image: shownImage }}
            className="size-20 text-xl transition group-hover:brightness-75"
          />
          <span className="absolute inset-0 grid place-items-center bg-black/35 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera className="size-5" />
          </span>
          {busy ? (
            <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">
              <Spinner className="size-5" />
            </span>
          ) : null}
        </button>
      </div>

      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? <Spinner className="size-3.5" /> : <Camera className="size-3.5" />}
            {busy ? (status === "uploading" ? "Uploading..." : "Saving...") : image || preview ? "Change photo" : "Upload photo"}
          </Button>
          {(image || preview) && !busy ? (
            <Button type="button" variant="ghost" size="sm" onClick={removePhoto} className="text-muted-foreground">
              <Trash2 className="size-3.5" />
              Remove
            </Button>
          ) : null}
        </div>

        <p
          aria-live="polite"
          className={
            status === "error"
              ? "flex items-start gap-1.5 text-xs text-signal"
              : status === "done"
                ? "flex items-start gap-1.5 text-xs text-coach"
                : "text-xs text-muted-foreground"
          }
        >
          {status === "error" ? <CircleAlert className="mt-0.5 size-3.5 shrink-0" /> : null}
          {status === "done" ? <CircleCheck className="mt-0.5 size-3.5 shrink-0" /> : null}
          {message ?? "JPG, PNG or WebP, up to 2 MB."}
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
    </div>
  )
}

/** Username and mobile number. The email is fixed because tickets are sent to it. */
export function ProfileDetailsForm({ username, phone }: { username: string; phone: string }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DetailsInput, unknown, DetailsValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { username, phone },
  })

  async function onSubmit(values: DetailsValues) {
    setFormError(null)
    setSaved(null)
    try {
      await apiFetch("/me", { method: "PATCH", json: values })
      setSaved("Your details are saved.")
      router.refresh()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        for (const [field, message] of Object.entries(error.errors)) {
          if (field === "username" || field === "phone") setError(field, { message })
        }
      }
      setFormError(error instanceof ApiError ? error.message : "That didn't work. Try again.")
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormAlert message={formError} />
      <SavedNote message={saved} />

      <AuthField
        id="username"
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        hint="Shown on your tickets. 3 to 20 letters, numbers or underscores."
        error={errors.username?.message}
        {...register("username")}
      />

      <AuthField
        id="phone"
        label="Mobile number"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        prefix="+88"
        hint="We call this number if a train is delayed or cancelled."
        error={errors.phone?.message}
        {...register("phone")}
      />

      <SubmitButton
        pending={isSubmitting}
        pendingLabel="Saving…"
        className="w-full sm:w-48"
      >
        Save changes
      </SubmitButton>
    </form>
  )
}

/** Changes the password and re-signs the session cookie. */
export function ChangePasswordForm() {
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  })

  async function onSubmit(values: PasswordValues) {
    setFormError(null)
    setSaved(null)
    try {
      await apiFetch("/me/password", { method: "PATCH", json: values })
      reset()
      setSaved("Your password is changed. Other devices stay logged in.")
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        for (const [field, message] of Object.entries(error.errors)) {
          if (field === "currentPassword" || field === "newPassword" || field === "confirmPassword") {
            setError(field, { message })
          }
        }
      }
      setFormError(error instanceof ApiError ? error.message : "That didn't work. Try again.")
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormAlert message={formError} />
      <SavedNote message={saved} />

      <AuthField
        id="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        revealable
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <AuthField
          id="newPassword"
          label="New password"
          type="password"
          autoComplete="new-password"
          revealable
          hint="At least 8 characters."
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <AuthField
          id="confirmNewPassword"
          label="New password again"
          type="password"
          autoComplete="new-password"
          revealable
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </div>

      <SubmitButton pending={isSubmitting} pendingLabel="Changing…" className="w-full sm:w-56">
        Change password
      </SubmitButton>
    </form>
  )
}
