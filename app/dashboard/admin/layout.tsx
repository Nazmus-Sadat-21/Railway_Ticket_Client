import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole } from "@/lib/session"

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole("admin", "/dashboard/admin")

  return (
    <DashboardShell
      role="admin"
      user={{ username: session.username, role: session.role, image: session.image }}
    >
      {children}
    </DashboardShell>
  )
}
