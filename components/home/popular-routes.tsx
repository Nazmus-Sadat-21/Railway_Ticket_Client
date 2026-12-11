"use client"

import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight, Clock3 } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { SectionHeading } from "@/components/home/section-heading"
import { findStation } from "@/lib/data/stations"
import { popularRoutes, type PopularRoute } from "@/lib/data/trains"
import { formatTaka } from "@/lib/site"
import { cn } from "@/lib/utils"

function RouteCard({
  route,
  todayIso,
  featured,
  className,
}: {
  route: PopularRoute
  todayIso: string
  featured?: boolean
  className?: string
}) {
  const from = findStation(route.fromCode)
  const to = findStation(route.toCode)
  if (!from || !to) return null

  const href = `/search?from=${from.code}&to=${to.code}&date=${todayIso}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(featured ? "lg:row-span-2" : "", className)}
    >
    <Link
      href={href}
      className={cn(
        "group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-2xl bg-coach-deep text-white outline-offset-4",
        featured ? "min-h-[26rem] lg:min-h-full" : "min-h-[15rem]"
      )}
    >
      <Image
        src={route.image}
        alt={route.imageAlt}
        fill
        sizes={featured ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
        className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[rgb(7_45_29/0.95)] via-[rgb(7_45_29/0.45)] to-transparent" />

      <div className={cn("p-5", featured && "sm:p-7")}>
        <p lang="bn" className="text-sm text-white/70">
          {from.nameBn.split(" ")[0]} থেকে {to.nameBn}
        </p>
        <h3
          className={cn(
            "font-signage mt-0.5 leading-none font-bold tracking-tight",
            featured ? "text-4xl sm:text-5xl" : "text-3xl"
          )}
        >
          {to.name}
        </h3>
        {featured ? <p className="mt-3 max-w-sm text-white/80">{route.note}</p> : null}

        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0 text-sm text-white/75">
            <p className="flex items-center gap-1.5">
              <Clock3 className="size-3.5" /> {route.duration} from Dhaka
            </p>
            <p className="mt-0.5 truncate">{route.trainNames.join(" or ")}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs whitespace-nowrap text-white/60">from</p>
            <p className="font-signage text-2xl leading-none font-semibold text-mustard tabular-nums">
              {formatTaka(route.fromFare)}
            </p>
          </div>
        </div>
      </div>

      <span
        aria-hidden
        className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/15 backdrop-blur transition-colors group-hover:bg-mustard group-hover:text-ink"
      >
        <ArrowUpRight className="size-5" />
      </span>
    </Link>
    </motion.div>
  )
}

export function PopularRoutes({
  todayIso,
  stationCodes,
}: {
  todayIso: string
  stationCodes: string[]
}) {
  // Only advertise routes a passenger can actually search: both stations must exist in the API.
  const served = new Set(stationCodes)
  const available = popularRoutes.filter(
    (route) => served.has(route.fromCode) && served.has(route.toCode)
  )
  const [featured, ...rest] = available.length ? available : popularRoutes

  return (
    <section id="routes" aria-labelledby="routes-title" className="bg-secondary/50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SectionHeading id="routes-title" bn="জনপ্রিয় রুট" title="Where Dhaka travels by train">
            <p>The routes that sell out first. Pick one to see today&apos;s trains.</p>
          </SectionHeading>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr] lg:grid-rows-2">
          <RouteCard route={featured} todayIso={todayIso} featured />
          {rest.map((route, index) => (
            <RouteCard
              key={route.toCode}
              route={route}
              todayIso={todayIso}
              className={
                rest.length % 2 === 1 && index === rest.length - 1 ? "lg:col-span-2" : undefined
              }
            />
          ))}
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          Prices are the lowest Shovan Chair fare from Dhaka, as demo values. Live fares come from the fare table once booking opens.
        </p>
      </div>
    </section>
  )
}
