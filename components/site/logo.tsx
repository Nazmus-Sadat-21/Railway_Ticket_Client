import Link from "next/link"

import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * Mark: a speeding train on a Bangladesh rail ticket. A peeled red stub sits
 * behind the green ticket, with a white train and speed lines in front. Shapes
 * stay chunky so the mark reads at navbar size.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[0.85rem] bg-[#F4F7F5] shadow-[0_8px_18px_-10px_rgba(7,61,39,.8)] ring-1 ring-[#0B5D3B]/15",
        className
      )}
    >
      <svg viewBox="0 0 44 38" className="relative size-[2rem]" fill="none">
        {/* peeled red stub behind the ticket */}
        <path
          d="M5.9 15.8C6.2 11 8.9 5.4 11.1 3.7c1.3-1 2.7-.7 3.7.2L30.4 15.8Z"
          fill="#D7263D"
        />

        {/* ticket body */}
        <rect x="3.4" y="14.2" width="37.6" height="20.4" rx="4.2" fill="#0B5D3B" />

        {/* perforation, running from the stub into the ticket */}
        <path
          d="M9.2 8v22.4"
          stroke="#F4F7F5"
          strokeOpacity=".7"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="1.4 2"
        />

        {/* train: raked nose at the left, flat tail at the right */}
        <path
          d="M14.2 30.4c-.4-3 1-5.7 3.2-7.6 2.6-2.3 6-3.7 9.4-3.7h1.2c.6 0 1 .4 1 1v10.3Z"
          fill="#F7FAF8"
        />

        {/* cab window */}
        <ellipse
          cx="18.6"
          cy="25.4"
          rx="2.7"
          ry="1.7"
          transform="rotate(-30 18.6 25.4)"
          fill="#0B5D3B"
          fillOpacity=".92"
        />
        {/* coach windows */}
        <rect x="22.3" y="24.2" width="2.4" height="3.4" rx="1.1" fill="#0B5D3B" fillOpacity=".92" />
        <rect x="25.6" y="24.2" width="2.3" height="3.4" rx="1.1" fill="#0B5D3B" fillOpacity=".92" />

        {/* speed lines chasing the train */}
        <path
          d="M31.4 21.9h5M30.9 25.4h7.4M31.8 28.9h4.4"
          stroke="#F7FAF8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="38.7" cy="20.3" r="1.05" fill="#F7FAF8" />
        <circle cx="39.7" cy="27.2" r=".85" fill="#F7FAF8" />

        {/* livery stripes along the ticket edge */}
        <path d="M6.4 31.7h31" stroke="#F4F7F5" strokeOpacity=".85" strokeWidth=".9" strokeLinecap="round" />
        <path d="M6.4 33h31" stroke="#D7263D" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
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
