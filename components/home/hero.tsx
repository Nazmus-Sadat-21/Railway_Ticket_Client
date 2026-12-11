"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { useEffect, useState } from "react"

import { TicketSearch } from "@/components/home/ticket-search"
import type { StationOption } from "@/lib/trips"
import { cn } from "@/lib/utils"

const slides = [
  {
    src: "/images/hero-green-fields.webp",
    alt: "A Bangladesh Railway intercity train passing green fields under an evening sky",
    caption: "Intercity train through the fields",
    credit: "Shahidul Hasan Roman",
  },
  {
    src: "/images/hero-locomotive.webp",
    alt: "A yellow, blue and red Bangladesh Railway diesel locomotive at a station",
    caption: "Locomotive 2506 waiting to couple",
    credit: "Wasiul Bahar",
  },
  {
    src: "/images/hero-platform.webp",
    alt: "Green intercity coaches with a red stripe standing at a covered platform",
    caption: "Intercity coaches at the platform",
    credit: "Tufan Mazhar Khan",
  },
]

const SLIDE_MS = 7000
const ease = [0.22, 1, 0.36, 1] as const

export function Hero({ todayIso, stations }: { todayIso: string; stations: StationOption[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (paused || reduceMotion) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS)
    return () => clearInterval(timer)
  }, [paused, reduceMotion])

  const slide = slides[index]

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[84svh] flex-col overflow-hidden rounded-b-3xl bg-coach-deep pt-16 text-white sm:min-h-[86svh] sm:rounded-b-[2rem] lg:min-h-[700px] xl:min-h-[760px] 2xl:min-h-[820px]"
    >
      {/* Photos */}
      <div className="absolute inset-0 -z-10">
        <AnimatePresence initial={false}>
          <motion.div
            key={slide.src}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
          >
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              transition={{ duration: SLIDE_MS / 1000 + 1.5, ease: "linear" }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        {/* Shade so the headline and ticket read on any photo */}
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(7_45_29/0.92)_0%,rgb(7_45_29/0.72)_38%,rgb(7_45_29/0.15)_70%),linear-gradient(to_top,rgb(7_45_29/0.95)_0%,transparent_45%)]" />
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-4 pb-8 sm:px-6 lg:px-8 lg:pb-12">
        <div className="max-w-2xl pt-10">
          <motion.p
            lang="bn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-lg font-medium text-mustard sm:text-xl"
          >
            ট্রেনের টিকিট, ঘরে বসেই
          </motion.p>

          <h1
            id="hero-title"
            className="font-signage mt-3 text-[3.1rem] leading-[0.92] font-bold tracking-tight sm:text-7xl lg:text-[5.6rem]"
          >
            {["Your seat on the", "next train home."].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.8, delay: 0.2 + i * 0.12, ease }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.55, ease }}
            className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg"
          >
            Search intercity trains from {stations.length} stations, pick your seat on the coach map, and pay
            with bKash, Nagad or card. Your QR ticket is ready before you leave the house.
          </motion.p>
        </div>

        <motion.div
          id="search"
          initial={{ opacity: 0, y: 48, rotate: -1.2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.9, delay: 0.7, ease }}
          className="mt-8 scroll-mt-24 lg:mt-10"
        >
          <TicketSearch todayIso={todayIso} stations={stations} />
        </motion.div>

        {/* Photo caption and slide controls */}
        <div className="mt-6 flex items-center justify-between gap-4 text-xs text-white/70">
          <p className="min-w-0 truncate" aria-live="polite">
            {slide.caption}. Photo: {slide.credit}, Wikimedia Commons
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => {
                  setIndex(i)
                  setPaused(true)
                }}
                aria-label={`Show photo ${i + 1} of ${slides.length}`}
                aria-current={i === index}
                className="group grid h-6 place-items-center px-0.5"
              >
                <span
                  className={cn(
                    "block h-1 rounded-full transition-all duration-500",
                    i === index ? "w-8 bg-mustard" : "w-4 bg-white/40 group-hover:bg-white/70"
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
