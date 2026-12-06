import { Mail, PhoneCall } from "lucide-react"
import Link from "next/link"

import { Logo } from "@/components/site/logo"
import { footerNav } from "@/lib/nav"
import { site } from "@/lib/site"

const paymentMethods = ["bKash", "Nagad", "Rocket", "Upay", "Visa", "Mastercard"]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-auto bg-coach-deep text-white dark:bg-[#08130d]">
      <div aria-hidden className="rail-track h-[18px] bg-background text-coach" />

      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-14 pb-10 sm:px-6 lg:grid-cols-[1.3fr_2fr] lg:px-8">
        <div className="max-w-sm">
          <Logo tone="light" />
          <p className="mt-5 text-[0.95rem] leading-relaxed text-white/75">
            Book intercity train seats across Bangladesh, from Kamalapur to Cox&apos;s Bazar,
            Sylhet to Khulna. Your ticket is a QR code on your phone.
          </p>

          <ul className="mt-6 space-y-2.5 text-sm">
            <li>
              <a
                href={`tel:${site.supportPhone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center gap-2.5 text-white/85 hover:text-white"
              >
                <PhoneCall className="size-4 text-mustard" />
                {site.supportPhone}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${site.supportEmail}`}
                className="inline-flex items-center gap-2.5 text-white/85 hover:text-white"
              >
                <Mail className="size-4 text-mustard" />
                {site.supportEmail}
              </a>
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {footerNav.map((group) => (
            <div key={group.title}>
              <h2 className="font-signage text-lg font-semibold text-mustard">{group.title}</h2>
              <ul className="mt-4 space-y-2.5 text-[0.95rem]">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-white/75 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 py-6">
          <span className="mr-2 text-sm text-white/60">Pay with</span>
          {paymentMethods.map((method) => (
            <span
              key={method}
              className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/85"
            >
              {method}
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-sm text-white/55 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {site.name}. A student project, not affiliated with Bangladesh Railway.
          </p>
          <p>
            Fares and timings shown are demo data.{" "}
            <Link href="/credits" className="underline underline-offset-4 hover:text-white">
              Photo credits
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
