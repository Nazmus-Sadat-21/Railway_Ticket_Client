"use client"

import { motion } from "framer-motion"

import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export function SubmitButton({
  pending,
  pendingLabel,
  children,
  disabled,
  className,
}: {
  pending: boolean
  pendingLabel: string
  children: React.ReactNode
  disabled?: boolean
  className?: string
}) {
  return (
    <motion.button
      type="submit"
      whileTap={{ scale: 0.98 }}
      disabled={pending || disabled}
      aria-disabled={pending || disabled}
      className={cn(
        "font-signage flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coach text-xl font-semibold text-white transition-colors hover:bg-coach-deep focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-ink dark:hover:bg-coach/85",
        className
      )}
    >
      {pending ? (
        <>
          <Spinner className="size-4.5" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </motion.button>
  )
}
