import type { Metadata } from "next"

import { ApiErrorCard } from "@/components/dashboard/api-error-card"
import { ProfileView } from "@/components/dashboard/profile-view"
import type { MeResponse } from "@/lib/dashboard"
import { serverApiFetch } from "@/lib/server-api"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = { title: "Profile" }

export default async function CustomerProfilePage() {
  await requireRole("customer", "/dashboard/customer/profile")

  let data: MeResponse
  try {
    data = await serverApiFetch<MeResponse>("/me")
  } catch (error) {
    return (
      <ApiErrorCard
        title="Your profile could not load"
        message={error instanceof Error ? error.message : "Try again in a minute."}
      />
    )
  }

  return <ProfileView user={data.user} />
}
