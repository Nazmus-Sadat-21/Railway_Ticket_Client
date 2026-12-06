import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole } from "@/lib/session"

export default async function OperatorDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole("operator", "/dashboard/operator")

  return (
    <DashboardShell
      role="operator"
      user={{ username: session.username, role: session.role, image: session.image }}
    >
      {children}
    </DashboardShell>
  )
}
