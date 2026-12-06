"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { AuthField } from "@/components/auth/auth-field"
import { FormAlert } from "@/components/auth/form-alert"
import { SubmitButton } from "@/components/auth/submit-button"
import { ApiError, apiFetch, type ApiUser } from "@/lib/api"
import { roleHome } from "@/lib/roles"
import { loginSchema, type LoginValues } from "@/lib/validators"

/** Only follow `next` to a page on this site, never to another domain. */
export function safeNext(next: string | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null
  return next
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const [redirecting, setRedirecting] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  })

  async function onSubmit(values: LoginValues) {
    setFormError(null)
    try {
      const { user } = await apiFetch<{ user: ApiUser }>("/auth/login", { json: values })
      setRedirecting(true)
      router.replace(safeNext(next) ?? roleHome[user.role])
      router.refresh()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        for (const [field, message] of Object.entries(error.errors)) {
          if (field === "identifier" || field === "password") setError(field, { message })
        }
      }
      setFormError(error instanceof ApiError ? error.message : "That didn't work. Try again.")
    }
  }

  const busy = isSubmitting || redirecting

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit, () => setFormError(null))}
      className="flex flex-col gap-5"
      aria-describedby="login-intro"
    >
      <FormAlert message={formError} />

      <AuthField
        id="identifier"
        label="Email or username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="you@example.com"
        error={errors.identifier?.message}
        {...register("identifier")}
      />

      <AuthField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        revealable
        error={errors.password?.message}
        {...register("password")}
      />

      <SubmitButton pending={busy} pendingLabel="Logging in…" className="mt-1">
        Log in
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        New to Rail Jatri?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-semibold text-coach underline-offset-4 hover:underline"
        >
          Create a passenger account
        </Link>
      </p>
    </form>
  )
}
