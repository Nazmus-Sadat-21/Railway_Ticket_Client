import { cn } from "@/lib/utils"

type PageLoaderProps = {
  label?: string
  className?: string
  full?: boolean
}

function Wheel({ className }: { className?: string }) {
  return (
    <g className={className}>
      <circle cx="0" cy="0" r="7" className="fill-coach-deep stroke-mustard" strokeWidth="2" />
      <circle cx="0" cy="0" r="2" className="fill-mustard" />
      <line x1="0" y1="-5" x2="0" y2="5" className="stroke-mustard/80" strokeWidth="1.2" />
      <line x1="-5" y1="0" x2="5" y2="0" className="stroke-mustard/80" strokeWidth="1.2" />
    </g>
  )
}

function TrainIcon() {
  return (
    <svg viewBox="0 0 220 90" className="h-24 w-56 overflow-visible" aria-hidden="true">
      {/* smoke */}
      <g className="fill-muted-foreground/35">
        <circle cx="46" cy="18" r="4" style={{ animation: "smoke-puff 1.8s ease-out infinite" }} />
        <circle cx="38" cy="10" r="3.2" style={{ animation: "smoke-puff 1.8s ease-out .5s infinite" }} />
        <circle cx="30" cy="4" r="2.6" style={{ animation: "smoke-puff 1.8s ease-out 1s infinite" }} />
      </g>

      <g style={{ animation: "train-chug .35s ease-in-out infinite" }}>
        {/* connector */}
        <rect x="122" y="46" width="14" height="5" rx="1.5" className="fill-coach-deep/70" />
        {/* engine body */}
        <path
          d="M20 58 L20 34 Q20 28 26 28 L50 28 L50 20 L34 20 L34 14 L66 14 L66 28 L108 28 Q118 28 122 38 L122 58 Z"
          className="fill-coach"
        />
        {/* cabin */}
        <path d="M86 28 L108 28 Q118 28 122 38 L122 44 L86 44 Z" className="fill-coach-deep" />
        <rect x="94" y="31" width="10" height="9" rx="1.5" className="fill-sky-200/80 dark:fill-sky-300/30" />
        <rect x="108" y="31" width="9" height="9" rx="1.5" className="fill-sky-200/80 dark:fill-sky-300/30" />
        {/* chimney */}
        <rect x="42" y="18" width="12" height="12" rx="1" className="fill-coach-deep" />
        <rect x="39" y="15" width="18" height="5" rx="1.5" className="fill-coach-deep" />
        {/* livery stripe */}
        <rect x="20" y="50" width="102" height="3" className="fill-mustard" />
        <rect x="20" y="53" width="102" height="4" className="fill-signal/85" />
        {/* front bumper */}
        <rect x="14" y="48" width="8" height="10" rx="2" className="fill-mustard" />
        <circle cx="108" cy="40" r="3" className="fill-mustard/90" />

        {/* coach */}
        <rect x="132" y="24" width="74" height="34" rx="4" className="fill-coach" />
        <rect x="132" y="24" width="74" height="7" rx="4" className="fill-coach-deep" />
        <rect x="140" y="33" width="12" height="10" rx="1.5" className="fill-sky-200/80 dark:fill-sky-300/30" />
        <rect x="158" y="33" width="12" height="10" rx="1.5" className="fill-sky-200/80 dark:fill-sky-300/30" />
        <rect x="176" y="33" width="12" height="10" rx="1.5" className="fill-sky-200/80 dark:fill-sky-300/30" />
        <rect x="190" y="33" width="10" height="22" rx="1.5" className="fill-coach-deep/60" />
        <rect x="132" y="50" width="74" height="3" className="fill-mustard" />
        <rect x="132" y="53" width="74" height="4" className="fill-signal/85" />

        {/* wheels (spin) */}
        <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "wheel-spin .8s linear infinite" }}>
          <g transform="translate(42 64)"><Wheel /></g>
          <g transform="translate(74 64)"><Wheel /></g>
          <g transform="translate(104 64)"><Wheel /></g>
          <g transform="translate(152 64)"><Wheel /></g>
          <g transform="translate(186 64)"><Wheel /></g>
        </g>
        {/* wheel rod */}
        <line x1="42" y1="68" x2="104" y2="68" className="stroke-coach-deep" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* track */}
      <g>
        <line x1="0" y1="73" x2="220" y2="73" className="stroke-muted-foreground/40" strokeWidth="2" />
        <line x1="0" y1="79" x2="220" y2="79" className="stroke-muted-foreground/40" strokeWidth="2" />
        <g style={{ animation: "rail-slide .7s linear infinite" }}>
          {Array.from({ length: 18 }).map((_, i) => (
            <rect key={i} x={i * 26} y="71" width="10" height="10" rx="1" className="fill-muted-foreground/20" />
          ))}
        </g>
      </g>
    </svg>
  )
}

export function PageLoader({ label = "Loading...", className, full = true }: PageLoaderProps) {
  return (
    <div
      className={cn("flex w-full items-center justify-center px-6", full ? "min-h-[60vh]" : "py-16", className)}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative">
          <div className="absolute inset-x-4 -bottom-1 h-3 rounded-full bg-coach/10 blur-md" />
          <div style={{ animation: "train-roll 2.4s ease-in-out infinite" }}>
            <TrainIcon />
          </div>
        </div>
        <div className="space-y-1">
          <p className="font-signage text-sm font-semibold tracking-[0.18em] text-coach uppercase dark:text-primary">
            {label}
          </p>
          <p className="text-xs text-muted-foreground">Please wait a moment</p>
        </div>
      </div>
    </div>
  )
}
