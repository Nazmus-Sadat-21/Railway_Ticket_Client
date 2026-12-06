"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthField } from "@/components/auth/auth-field"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { ApiError, apiFetch } from "@/lib/api"
import { phoneRules, usernameRules } from "@/lib/validators"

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
