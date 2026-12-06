"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { AuthField } from "@/components/auth/auth-field"
import { AvatarUpload } from "@/components/auth/avatar-upload"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { ApiError, apiFetch, type ApiUser } from "@/lib/api"
import { roleHome } from "@/lib/roles"
import { registerSchema, type RegisterInput, type RegisterValues } from "@/lib/validators"

const FIELDS = ["username", "email", "phone", "password", "confirmPassword"] as const

export function RegisterForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { username: "", email: "", phone: "", password: "", confirmPassword: "" },
  })

  async function onSubmit(values: RegisterValues) {
    setFormError(null)
    try {
      const { user } = await apiFetch<{ user: ApiUser }>("/auth/register", { json: values })
      setRedirecting(true)
      router.replace(roleHome[user.role])
      router.refresh()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        for (const [field, message] of Object.entries(error.errors)) {
          const name = FIELDS.find((f) => f === field)
          if (name) setError(name, { message }, { shouldFocus: true })
        }
      }
      setFormError(error instanceof ApiError ? error.message : "That didn't work. Try again.")
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit, () => setFormError(null))}
      className="flex flex-col gap-5"
    >
      <FormAlert message={formError} />

      <AvatarUpload
        onChange={(url) => setValue("image", url)}
        onBusyChange={setUploading}
      />

      <AuthField
        id="username"
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        hint="3 to 20 letters, numbers or underscores. Shown on your tickets."
        error={errors.username?.message}
        {...register("username")}
      />

      <AuthField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        hint="We send your tickets and refund updates here."
        error={errors.email?.message}
        {...register("email")}
      />

      <AuthField
        id="phone"
        label="Mobile number"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        prefix="+88"
        placeholder="01712345678"
        hint="Any Bangladeshi operator: Grameenphone, Robi, Banglalink, Teletalk."
        error={errors.phone?.message}
        {...register("phone")}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          revealable
          hint="At least 8 characters."
          error={errors.password?.message}
          {...register("password")}
        />
        <AuthField
          id="confirmPassword"
          label="Password again"
          type="password"
          autoComplete="new-password"
          revealable
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </div>

      <SubmitButton
        pending={isSubmitting || redirecting}
        pendingLabel="Creating your account…"
        disabled={uploading}
        className="mt-1"
      >
        {uploading ? "Waiting for the picture…" : "Create account"}
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-coach underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  )
}
