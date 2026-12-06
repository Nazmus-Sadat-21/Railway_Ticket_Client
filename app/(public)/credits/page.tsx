import type { Metadata } from "next"
import Image from "next/image"

import { imageCredits } from "@/lib/data/image-credits"

export const metadata: Metadata = {
  title: "Photo credits",
  description: "The photographers whose Creative Commons photos appear on this site.",
}

export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      <p lang="bn" className="font-medium text-coach">
        ছবির কৃতিত্ব
      </p>
      <h1 className="font-signage mt-1 text-5xl font-bold tracking-tight">Photo credits</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Every photo on this site was taken by a member of the Wikimedia Commons community and is
        shared under a Creative Commons licence. We resized them for the web; nothing else was
        changed.
      </p>

      <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {imageCredits.map((credit) => (
          <li key={credit.file}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
              <Image
                src={credit.file}
                alt=""
                fill
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
            <p className="mt-3 font-semibold">{credit.author}</p>
            <p className="text-sm text-muted-foreground">
              <a
                href={credit.source}
                className="underline underline-offset-4 hover:text-foreground"
                target="_blank"
                rel="noreferrer"
              >
                {credit.title}
              </a>
              , {credit.license}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
