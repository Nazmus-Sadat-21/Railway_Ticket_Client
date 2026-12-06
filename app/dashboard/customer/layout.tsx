import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole } from "@/lib/session"

export default async function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole("customer", "/dashboard/customer")

  return (
    <DashboardShell
      role="customer"
      user={{ username: session.username, role: session.role, image: session.image }}
    >
      {children}
    </DashboardShell>
  )
}
