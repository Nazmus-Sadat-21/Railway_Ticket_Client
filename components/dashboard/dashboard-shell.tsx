"use client"

import { ArrowLeft, LogOut, Menu } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { Logo } from "@/components/site/logo"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { useLogout } from "@/components/site/use-logout"
import { UserAvatar, UserMenu } from "@/components/site/user-menu"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { dashboardNav } from "@/lib/nav"
import { roleLabel, type Role } from "@/lib/roles"
import { cn } from "@/lib/utils"

/** The parts of the session the dashboard chrome needs. Serializable from a server layout. */
export type DashboardUser = {
  username: string
  role: Role
  image?: string
}

/** `/dashboard/customer` is home; child pages highlight their own link. */
function isActiveLink(pathname: string, home: string, href: string) {
  return href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardShell({
  role,
  user,
  children,
}: {
  role: Role
  user: DashboardUser
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const home = `/dashboard/${role}`
  const links = dashboardNav[role]
  const { logout, pending } = useLogout()
  const [open, setOpen] = useState(false)

  const current =
    [...links]
      .sort((a, b) => b.href.length - a.href.length)
      .find((link) => isActiveLink(pathname, home, link.href)) ?? links[0]

  const nav = (onNavigate?: () => void) => (
    <ul className="space-y-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = isActiveLink(pathname, home, href)
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-coach text-white shadow-sm dark:text-ink"
                  : "text-foreground/70 hover:bg-muted hover:text-foreground"
              )}
            >
              {Icon ? (
                <Icon
                  className={cn(
                    "size-4.5",
                    active
                      ? "text-white dark:text-ink"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
              ) : null}
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )

  const account = (
    <div className="flex items-center gap-2">
      <UserAvatar user={user} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{user.username}</p>
        <p className="truncate text-xs text-muted-foreground">{roleLabel[role]}</p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={logout}
        disabled={pending}
        aria-label="Log out"
        title="Log out"
      >
        <LogOut />
      </Button>
    </div>
  )

  return (
    <div className="min-h-svh bg-muted/30 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-border/70 bg-background lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
        <div className="flex h-16 shrink-0 items-center border-b border-border/70 px-5">
          <Logo />
        </div>
        <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {roleLabel[role]}
          </p>
          {nav()}
        </nav>
        <div className="shrink-0 border-t border-border/70 p-3">
          {account}
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "-ml-3 mt-1 justify-start gap-2 text-muted-foreground hover:text-foreground"
            )}
          >
            <ArrowLeft className="size-4" />
            Back to the site
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  className="lg:hidden"
                  aria-label="Open dashboard menu"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[86%] gap-0 p-0 sm:max-w-xs">
              <SheetHeader className="border-b px-5 py-4">
                <SheetTitle className="sr-only">Dashboard menu</SheetTitle>
                <SheetDescription className="sr-only">Pages for your account</SheetDescription>
                <Logo />
              </SheetHeader>
              <nav aria-label="Dashboard" className="flex-1 overflow-y-auto p-3">
                {nav(() => setOpen(false))}
              </nav>
              <div className="mt-auto flex flex-col gap-2 border-t p-3">
                {account}
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start gap-2 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ArrowLeft className="size-4" />
                  Back to the site
                </Link>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 flex-col lg:hidden">
            <p className="truncate font-signage text-base leading-tight font-semibold">
              {current?.label ?? roleLabel[role]}
            </p>
            <p className="text-xs text-muted-foreground">{roleLabel[role]}</p>
          </div>
          <div className="hidden min-w-0 flex-col lg:flex">
            <p className="truncate font-signage text-lg leading-tight font-semibold">
              {current?.label ?? roleLabel[role]}
            </p>
            <p className="text-xs text-muted-foreground">
              {roleLabel[role]} · {user.username}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <UserMenu user={user} onDark={false} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
