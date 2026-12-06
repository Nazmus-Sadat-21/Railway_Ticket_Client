import { redirect } from "next/navigation"

import { roleHome } from "@/lib/roles"
import { getSession } from "@/lib/session"

/** `/dashboard` sends each user to their own role's dashboard. */
export default async function DashboardIndex() {
  const session = await getSession()
  if (!session) redirect("/login?next=/dashboard")
  redirect(roleHome[session.role])
}
