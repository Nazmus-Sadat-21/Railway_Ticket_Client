import { Armchair, QrCode, Search, Wallet } from "lucide-react"

import { SectionHeading } from "@/components/home/section-heading"
import { site } from "@/lib/site"

const steps = [
  {
    icon: Search,
    title: "Find your train",
    bn: "ট্রেন খুঁজুন",
    body: "Choose where you leave from, where you are going and the date. You see every train with seats left in each class.",
  },
  {
    icon: Armchair,
    title: "Pick your seats",
    bn: "সিট বাছুন",
    body: `Tap seats on the coach map, up to ${site.rules.maxSeatsPerBooking} per booking. We hold them for you for ${site.rules.holdMinutes} minutes.`,
  },
  {
    icon: Wallet,
    title: "Pay your way",
    bn: "পেমেন্ট করুন",
    body: "Pay with bKash, Nagad, Rocket or a card. Your seats are confirmed the moment the payment clears.",
  },
  {
    icon: QrCode,
    title: "Show the QR",
    bn: "কিউআর দেখান",
    body: "Your e-ticket has a QR code. Staff scan it at the gate or on board. You can also save it as a PDF.",
  },
]

/** The four steps drawn as stops on a rail line: horizontal from md, vertical on phones. */
export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="how-title" bn="কীভাবে টিকিট কাটবেন" title="Four stops from search to seat" />

        <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
          {/* The track */}
          <span
            aria-hidden
            className="absolute top-2 bottom-2 left-[1.375rem] w-1.5 rounded-full bg-[repeating-linear-gradient(to_bottom,var(--coach)_0_10px,transparent_10px_16px)] opacity-30 md:top-[1.375rem] md:right-[12%] md:bottom-auto md:left-[12%] md:h-1.5 md:w-auto md:bg-[repeating-linear-gradient(to_right,var(--coach)_0_10px,transparent_10px_16px)]"
          />
          {steps.map((step, i) => (
            <li key={step.title} className="relative flex gap-5 md:flex-col md:items-center md:text-center">
              <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-4 border-background bg-coach text-white ring-2 ring-coach/25 dark:text-ink">
                <step.icon className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-muted-foreground tabular-nums">
                  Stop {i + 1}
                </p>
                <h3 className="font-signage mt-0.5 text-2xl font-semibold">{step.title}</h3>
                <p lang="bn" className="text-sm text-coach">
                  {step.bn}
                </p>
                <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground md:mx-auto">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
