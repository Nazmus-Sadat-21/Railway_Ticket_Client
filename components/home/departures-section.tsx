import Image from "next/image"

import { DepartureBoard } from "@/components/home/departure-board"
import { SectionHeading } from "@/components/home/section-heading"
import { kamalapurDepartures } from "@/lib/data/trains"

export function DeparturesSection({ nowMinutes }: { nowMinutes: number }) {
  return (
    <section id="departures" aria-labelledby="departures-title" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:px-8">
        <div>
          <SectionHeading id="departures-title" bn="আজকের ট্রেন" title="Leaving Kamalapur today">
            <p>
              Intercity trains from Dhaka run from first light until nearly midnight. Check the
              platform and any delay before you set out for the station.
            </p>
          </SectionHeading>

          <figure className="mt-8 hidden lg:block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image
                src="/images/station-kamalapur.webp"
                alt="The long platforms and curved roof canopies of Kamalapur railway station"
                fill
                sizes="(min-width: 1024px) 34vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-sm text-muted-foreground">
              Kamalapur, Dhaka&apos;s main station. Photo: AhnafZarif, Wikimedia Commons
            </figcaption>
          </figure>
        </div>

        <div>
          <DepartureBoard departures={kamalapurDepartures} initialNow={nowMinutes} />
          <p className="mt-3 text-sm text-muted-foreground">
            Demo timetable. Train names and numbers are real; times, platforms and delays are
            examples until live status arrives.
          </p>
        </div>
      </div>
    </section>
  )
}
