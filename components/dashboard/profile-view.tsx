import { UserAvatar } from "@/components/site/user-menu"
import { ChangePasswordForm, ProfileDetailsForm } from "@/components/dashboard/profile-forms"
import type { MeResponse } from "@/lib/dashboard"
import { roleLabel } from "@/lib/roles"

/** Shared profile body for the customer and operator dashboards. */
export function ProfileView({ user }: { user: MeResponse["user"] }) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <header className="flex items-center gap-4">
        <UserAvatar
          user={{ username: user.username, role: user.role, image: user.image ?? undefined }}
          className="size-16 text-lg"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.16em] text-coach uppercase">
            {roleLabel[user.role]}
          </p>
          <h1 className="font-signage text-2xl font-bold tracking-tight">Your profile</h1>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </header>

      <section aria-labelledby="details-heading" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 id="details-heading" className="font-signage text-lg font-semibold">
          Details
        </h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Tickets and refund updates go to {user.email}. Contact support to change the email.
        </p>
        <ProfileDetailsForm username={user.username} phone={user.phone} />
      </section>

      <section aria-labelledby="password-heading" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 id="password-heading" className="font-signage text-lg font-semibold">
          Password
        </h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Use a password you don&apos;t use anywhere else.
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  )
}
