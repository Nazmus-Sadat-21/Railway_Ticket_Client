import Link from "next/link"

import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Mark: the front of a coach in livery, with the Bangla letter "র" (ra, for rail). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[0.7rem] bg-coach text-platform",
        className
      )}
    >
      <span className="font-signage -mt-1.5 text-[1.35rem] leading-none font-bold">র</span>
      <span className="livery-stripe absolute inset-x-0 bottom-0 h-2.5" />
    </span>
  )
}

export function Logo({
  className,
  tone = "default",
}: {
  className?: string
  tone?: "default" | "light"
}) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-md outline-offset-4",
        className
      )}
    >
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-signage text-xl font-bold tracking-tight",
            tone === "light" ? "text-white" : "text-foreground"
          )}
        >
          {site.name}
        </span>
        <span
          className={cn(
            "text-[0.7rem] font-medium",
            tone === "light" ? "text-white/75" : "text-muted-foreground"
          )}
        >
          {site.nameBn}
        </span>
      </span>
    </Link>
  )
}
