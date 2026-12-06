import type { SeatClass } from "@/lib/data/classes"

/**
 * Demo departures from Dhaka (Kamalapur). Train names and numbers are real Bangladesh Railway
 * intercity services; times, platforms and delays are approximate demo values.
 * Replaced by the live trips API in Module 5 and Module 10.
 */
export type Departure = {
  number: number
  name: string
  nameBn: string
  toCode: string
  /** Minutes after midnight, Dhaka time. */
  departs: number
  platform: number
  delayMinutes: number
  classes: SeatClass[]
}

const t = (h: number, m: number) => h * 60 + m

export const kamalapurDepartures: Departure[] = [
  { number: 709, name: "Parabat Express", nameBn: "পারাবত এক্সপ্রেস", toCode: "SYL", departs: t(6, 20), platform: 3, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S"] },
  { number: 788, name: "Sonar Bangla Express", nameBn: "সোনার বাংলা এক্সপ্রেস", toCode: "CTG", departs: t(7, 0), platform: 1, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S"] },
  { number: 707, name: "Tista Express", nameBn: "তিস্তা এক্সপ্রেস", toCode: "DWB", departs: t(7, 30), platform: 5, delayMinutes: 10, classes: ["SHOVAN", "S_CHAIR", "SNIGDHA"] },
  { number: 726, name: "Sundarban Express", nameBn: "সুন্দরবন এক্সপ্রেস", toCode: "KHL", departs: t(8, 15), platform: 2, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S", "AC_B"] },
  { number: 705, name: "Ekota Express", nameBn: "একতা এক্সপ্রেস", toCode: "PCG", departs: t(10, 10), platform: 4, delayMinutes: 25, classes: ["SHOVAN", "S_CHAIR", "SNIGDHA", "AC_B"] },
  { number: 753, name: "Silk City Express", nameBn: "সিল্কসিটি এক্সপ্রেস", toCode: "RAJ", departs: t(14, 45), platform: 6, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S"] },
  { number: 773, name: "Kalni Express", nameBn: "কালনী এক্সপ্রেস", toCode: "SYL", departs: t(16, 0), platform: 3, delayMinutes: 0, classes: ["SHOVAN", "S_CHAIR", "SNIGDHA"] },
  { number: 702, name: "Subarna Express", nameBn: "সুবর্ণ এক্সপ্রেস", toCode: "CTG", departs: t(16, 30), platform: 1, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S"] },
  { number: 739, name: "Upaban Express", nameBn: "উপবন এক্সপ্রেস", toCode: "SYL", departs: t(21, 50), platform: 4, delayMinutes: 15, classes: ["S_CHAIR", "F_BERTH", "SNIGDHA", "AC_B"] },
  { number: 814, name: "Cox's Bazar Express", nameBn: "কক্সবাজার এক্সপ্রেস", toCode: "CXB", departs: t(22, 30), platform: 2, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S", "AC_B"] },
  { number: 759, name: "Padma Express", nameBn: "পদ্মা এক্সপ্রেস", toCode: "RAJ", departs: t(23, 0), platform: 6, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_B"] },
  { number: 795, name: "Benapole Express", nameBn: "বেনাপোল এক্সপ্রেস", toCode: "BNP", departs: t(23, 45), platform: 5, delayMinutes: 0, classes: ["S_CHAIR", "SNIGDHA", "AC_S"] },
]

export type PopularRoute = {
  fromCode: string
  toCode: string
  image: string
  imageAlt: string
  trainNames: string[]
  duration: string
  fromFare: number
  note: string
}

export const popularRoutes: PopularRoute[] = [
  {
    fromCode: "DHK",
    toCode: "CXB",
    image: "/images/station-coxs-bazar.webp",
    imageAlt: "The shell-shaped Cox's Bazar railway station building behind a reflecting pool",
    trainNames: ["Cox's Bazar Express", "Parjotak Express"],
    duration: "8h 50m",
    fromFare: 695,
    note: "Overnight to the sea. Book early on long weekends.",
  },
  {
    fromCode: "DHK",
    toCode: "CTG",
    image: "/images/station-chattogram.webp",
    imageAlt: "Platforms at Chattogram railway station",
    trainNames: ["Subarna Express", "Sonar Bangla Express"],
    duration: "5h 10m",
    fromFare: 405,
    note: "Non-stop runs on the busiest line in the country.",
  },
  {
    fromCode: "DHK",
    toCode: "SYL",
    image: "/images/station-sylhet.webp",
    imageAlt: "Platform one at Sylhet railway station under a green glass roof",
    trainNames: ["Parabat Express", "Upaban Express"],
    duration: "6h 40m",
    fromFare: 375,
    note: "Through the tea gardens of Srimangal.",
  },
  {
    fromCode: "DHK",
    toCode: "RAJ",
    image: "/images/station-rajshahi.webp",
    imageAlt: "Passengers waiting on a busy platform at Rajshahi railway station",
    trainNames: ["Silk City Express", "Padma Express"],
    duration: "5h 45m",
    fromFare: 405,
    note: "Across the Jamuna to the silk city.",
  },
  {
    fromCode: "DHK",
    toCode: "KHL",
    image: "/images/station-khulna.webp",
    imageAlt: "The front of Khulna railway station",
    trainNames: ["Sundarban Express", "Jahanabad Express"],
    duration: "4h 50m",
    fromFare: 505,
    note: "Over the Padma Bridge rail link.",
  },
]
