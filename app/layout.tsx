import type { Metadata, Viewport } from "next"
import { Anek_Bangla, Hind_Siliguri } from "next/font/google"

import "./globals.css"
import { MotionProvider } from "@/components/motion-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { publicEnv } from "@/lib/env"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

const anek = Anek_Bangla({
  subsets: ["latin", "bengali"],
  axes: ["wdth"],
  variable: "--font-anek",
  display: "swap",
})

const hind = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: `${site.name}: ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1a13" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", anek.variable, hind.variable)}
    >
      <body className="min-h-svh font-sans">
        <ThemeProvider defaultTheme="light">
          <MotionProvider>{children}</MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
