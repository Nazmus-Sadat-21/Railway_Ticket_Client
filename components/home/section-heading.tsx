import { cn } from "@/lib/utils"

/** Bilingual section heading, set like a station sign: Bangla above, English below. */
export function SectionHeading({
  id,
  bn,
  title,
  children,
  className,
  tone = "default",
}: {
  id: string
  bn: string
  title: string
  children?: React.ReactNode
  className?: string
  tone?: "default" | "light"
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <p
        lang="bn"
        className={cn("text-base font-medium", tone === "light" ? "text-mustard" : "text-coach")}
      >
        {bn}
      </p>
      <h2
        id={id}
        className="font-signage mt-1 text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl"
      >
        {title}
      </h2>
      {children ? (
        <div
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-lg",
            tone === "light" ? "text-white/75" : "text-muted-foreground"
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
