import type { Metadata } from "next"

import { RegisterForm } from "@/components/auth/register-form"

export const metadata: Metadata = {
  title: "Create an account",
  description: "One account for tickets, refunds and your travel history.",
}

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-coach uppercase">
          Join Rail Jatri
        </p>
        <h1 className="font-signage text-3xl font-bold tracking-tight sm:text-4xl">
          Create your account
        </h1>
        <p id="register-intro" className="text-muted-foreground">
          Booking takes a minute. Your e-ticket arrives by email, and refunds go back the same way
          you paid.
        </p>
      </header>

      <RegisterForm />
    </div>
  )
}
