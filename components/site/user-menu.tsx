"use client"

import { ChevronDown, LogOut } from "lucide-react"
import Link from "next/link"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLogout } from "@/components/site/use-logout"
import { accountMenu } from "@/lib/nav"
import { roleLabel } from "@/lib/roles"
import type { NavUser } from "@/components/site/navbar"
import { cn } from "@/lib/utils"

export function initials(name: string) {
  return name.slice(0, 2).toUpperCase()
}

export function UserAvatar({ user, className }: { user: NavUser; className?: string }) {
  return (
    <Avatar className={className}>
      {user.image ? <AvatarImage src={user.image} alt="" /> : null}
      <AvatarFallback className="bg-mustard font-semibold text-ink">
        {initials(user.username)}
      </AvatarFallback>
    </Avatar>
  )
}

export function UserMenu({ user, onDark }: { user: NavUser; onDark: boolean }) {
  const { logout, pending } = useLogout()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          onDark ? "text-white hover:bg-white/10" : "hover:bg-muted"
        )}
        aria-label={`Account menu for ${user.username}`}
      >
        <UserAvatar user={user} />
        <span className="max-w-28 truncate">{user.username}</span>
        <ChevronDown className="size-3.5 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
            <span className="text-sm font-semibold text-foreground">{user.username}</span>
            <span>{roleLabel[user.role]}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {accountMenu[user.role].map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem key={href} render={<Link href={href} />} className="py-1.5">
              {Icon ? <Icon /> : null}
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="py-1.5"
          disabled={pending}
          onClick={logout}
        >
          <LogOut />
          {pending ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
