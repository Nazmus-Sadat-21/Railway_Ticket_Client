import { BedDouble, Snowflake } from "lucide-react"
import Image from "next/image"

import { SectionHeading } from "@/components/home/section-heading"
import { seatClasses } from "@/lib/data/classes"
import { formatTaka } from "@/lib/site"

export function CoachClasses() {
  return (
    <section
      id="classes"
      aria-labelledby="classes-title"
      className="bg-coach-deep py-20 text-white sm:py-28 dark:bg-[#0a1f15]"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-8">
        <div>
          <SectionHeading id="classes-title" bn="কোচের শ্রেণি" title="Seven ways to ride" tone="light">
            <p>
              Every intercity train carries a mix of these classes. Non-AC chairs are the
              everyday choice; berths make an overnight trip to Cox&apos;s Bazar or Panchagarh feel
              short.
            </p>
          </SectionHeading>

          <figure className="mt-8">
            <div className="relative aspect-[3/2] overflow-hidden rounded-2xl">
              <Image
                src="/images/coach-window-vendor.webp"
                alt="A vendor sells snacks at the window of a green Bangladesh Railway coach"
                fill
                sizes="(min-width: 1024px) 38vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-sm text-white/55">
              Snacks at the window, a part of every journey. Photo: Sudipta Arka Das, Wikimedia
              Commons
            </figcaption>
          </figure>
        </div>

        <div>
          <div className="flex items-baseline justify-between border-b border-white/15 pb-3 text-sm text-white/55">
            <span>Class</span>
            <span>Dhaka to Chattogram, demo fare</span>
          </div>
          <ul>
            {seatClasses.map((c) => (
              <li
                key={c.code}
                className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-b border-white/10 py-5"
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="font-signage text-2xl font-semibold">{c.name}</h3>
                  <span lang="bn" className="text-white/60">
                    {c.nameBn}
                  </span>
                  <span className="flex gap-1.5">
                    {c.airConditioned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/85">
                        <Snowflake className="size-3" /> AC
                      </span>
                    ) : null}
                    {c.sleeper ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/85">
                        <BedDouble className="size-3" /> Sleeper
                      </span>
                    ) : null}
                  </span>
                </div>
                <p className="font-signage row-span-2 self-center text-right text-2xl font-semibold text-mustard tabular-nums">
                  {formatTaka(c.demoFare)}
                </p>
                <p className="max-w-md text-[0.95rem] leading-relaxed text-white/70">
                  {c.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
