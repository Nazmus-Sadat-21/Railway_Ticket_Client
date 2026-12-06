"use client"

import { MoonStar, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("rounded-full", className)}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Switch between light and dark theme"
    >
      <Sun className="hidden size-[1.1rem] dark:block" />
      <MoonStar className="size-[1.1rem] dark:hidden" />
    </Button>
  )
}
