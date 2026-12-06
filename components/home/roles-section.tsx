import { Building2, ScanLine, Ticket } from "lucide-react"
import Link from "next/link"

import { SectionHeading } from "@/components/home/section-heading"
import { roleLabel, type Role } from "@/lib/roles"

const desks: {
  role: Role
  icon: typeof Ticket
  title: string
  body: string
  tasks: string[]
  link: { label: string; href: string }
}[] = [
  {
    role: "customer",
    icon: Ticket,
    title: "For passengers",
    body: "Anyone can sign up with an email and a Bangladeshi mobile number.",
    tasks: ["Book and pay for seats", "Keep every ticket in one place", "Cancel and get a refund by the rules"],
    link: { label: "Create a passenger account", href: "/register" },
  },
  {
    role: "operator",
    icon: ScanLine,
    title: "For station staff",
    body: "Accounts are issued by head office and tied to one station.",
    tasks: ["Post delays and platform changes", "Scan QR tickets at the gate", "Sell counter tickets from the quota"],
    link: { label: "Staff log in", href: "/login" },
  },
  {
    role: "admin",
    icon: Building2,
    title: "For head office",
    body: "Runs the network that everyone else books on.",
    tasks: ["Set up stations, trains and routes", "Set fares and refund rules", "Follow sales, refunds and occupancy"],
    link: { label: "Admin log in", href: "/login" },
  },
]

export function RolesSection() {
  return (
    <section aria-labelledby="roles-title" className="border-y border-border bg-card py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <SectionHeading id="roles-title" bn="একটি প্ল্যাটফর্ম, তিনটি ডেস্ক" title="Both sides of the ticket counter">
          <p>
            Passengers, station staff and head office each get their own dashboard. When you log
            in, you land on yours.
          </p>
        </SectionHeading>

        <ul className="divide-y divide-border border-y border-border">
          {desks.map((desk) => (
            <li key={desk.role} className="grid gap-4 py-7 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-6">
              <span className="grid size-12 place-items-center rounded-xl bg-secondary text-coach">
                <desk.icon className="size-5" />
              </span>
              <div>
                <h3 className="font-signage text-2xl font-semibold">{desk.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {roleLabel[desk.role]} account. {desk.body}
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {desk.tasks.map((task) => (
                    <li key={task} className="rounded-md bg-muted px-2.5 py-1 text-sm">
                      {task}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={desk.link.href}
                className="text-sm font-semibold text-coach underline-offset-4 hover:underline sm:pt-1.5 sm:text-right"
              >
                {desk.link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
