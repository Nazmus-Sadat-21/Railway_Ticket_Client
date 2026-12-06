"use client"

import { motion, useMotionValueEvent, useScroll } from "framer-motion"
import { LogOut, Menu } from "lucide-react"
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { accountMenu, publicNav } from "@/lib/nav"
import { roleLabel, type Role } from "@/lib/roles"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** The parts of the session the navbar needs. Serializable, so the server layout can pass it. */
export type NavUser = {
  username: string
  role: Role
  image?: string
}

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24))

  // Only the home page has a photo under the header.
  const onDark = pathname === "/" && !scrolled

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300",
        onDark
          ? "border-b border-transparent bg-gradient-to-b from-black/45 to-transparent"
          : "border-b border-border/70 bg-background/85 shadow-[0_1px_0_0_rgb(0_0_0/0.02)] backdrop-blur-md"
      )}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8"
      >
        <Logo tone={onDark ? "light" : "default"} />

        <ul className="ml-4 hidden items-center gap-1 lg:flex">
          {publicNav.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  onDark
                    ? "text-white/85 hover:bg-white/10 hover:text-white"
                    : "text-foreground/75 hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle className={cn(onDark && "text-white hover:bg-white/10 hover:text-white")} />

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <UserMenu user={user} onDark={onDark} />
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "lg" }),
                    "px-3.5",
                    onDark && "text-white hover:bg-white/10 hover:text-white"
                  )}
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "px-4",
                    onDark && "bg-mustard text-ink hover:bg-mustard/90"
                  )}
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <MobileNav user={user} onDark={onDark} />
        </div>
      </nav>
    </header>
  )
}

function MobileNav({ user, onDark }: { user: NavUser | null; onDark: boolean }) {
  const [open, setOpen] = useState(false)
  const { logout, pending } = useLogout()
  const close = () => setOpen(false)

  const links = user ? [...publicNav, ...accountMenu[user.role]] : publicNav

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className={cn("lg:hidden", onDark && "text-white hover:bg-white/10 hover:text-white")}
            aria-label="Open menu"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[86%] gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Pages and account links</SheetDescription>
          {user ? (
            <div className="flex items-center gap-3 pr-8">
              <UserAvatar user={user} className="size-10" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.username}</p>
                <p className="text-sm text-muted-foreground">{roleLabel[user.role]}</p>
              </div>
            </div>
          ) : (
            <p className="pr-8 font-signage text-lg font-semibold">{site.tagline}</p>
          )}
        </SheetHeader>

        <ul className="flex flex-col p-3">
          {links.map((link, i) => (
            <motion.li
              key={link.href}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.04 * i + 0.08, duration: 0.25, ease: "easeOut" }}
            >
              <Link
                href={link.href}
                onClick={close}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
              >
                {link.icon ? <link.icon className="size-4.5 text-muted-foreground" /> : null}
                {link.label}
              </Link>
            </motion.li>
          ))}
        </ul>

        <SheetFooter className="border-t p-4">
          {user ? (
            <Button variant="outline" size="lg" className="h-11" onClick={logout} disabled={pending}>
              <LogOut />
              {pending ? "Logging out…" : "Log out"}
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={close}
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11")}
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={close}
                className={cn(buttonVariants({ size: "lg" }), "h-11")}
              >
                Create account
              </Link>
            </div>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
