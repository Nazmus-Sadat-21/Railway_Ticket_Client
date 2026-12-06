import { ArrowLeft } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Logo } from "@/components/site/logo"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { site } from "@/lib/site"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.1fr_1fr]">
      {/* Photo panel, large screens only */}
      <aside className="relative hidden overflow-hidden bg-coach-deep text-white lg:block">
        <Image
          src="/images/hero-platform.webp"
          alt="Green intercity coaches with a red stripe standing at a covered platform"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(7_45_29/0.95)_0%,rgb(7_45_29/0.55)_45%,rgb(7_45_29/0.2)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
          <p lang="bn" className="font-signage text-7xl leading-none font-bold text-mustard xl:text-8xl">
            শুভ যাত্রা
          </p>
          <p className="font-signage mt-3 text-3xl font-semibold">Have a good journey.</p>
          <p className="mt-4 max-w-md text-white/75">
            One account keeps your tickets, your refunds and your travel history in one place.
          </p>
          <p className="mt-10 text-xs text-white/55">
            Intercity coaches at the platform. Photo: Tufan Mazhar Khan, Wikimedia Commons
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-svh flex-col">
        <div aria-hidden className="livery-stripe h-2 lg:hidden" />
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="flex flex-col gap-2 px-5 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link href="/" className="inline-flex items-center gap-1.5 font-medium hover:text-foreground">
            <ArrowLeft className="size-4" />
            Back to train search
          </Link>
          <p>{site.name} is a student project.</p>
        </footer>
      </div>
    </div>
  )
}
