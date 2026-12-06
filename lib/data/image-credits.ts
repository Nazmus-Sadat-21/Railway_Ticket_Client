/**
 * Every photo on the site comes from Wikimedia Commons under a Creative Commons licence,
 * which requires attribution. This list feeds the /credits page.
 */
export type ImageCredit = {
  file: string
  title: string
  author: string
  license: string
  source: string
}

export const imageCredits: ImageCredit[] = [
  { file: "/images/hero-green-fields.webp", title: "Bangladesh Railway(1).jpg", author: "Shahidul Hasan Roman", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Bangladesh_Railway(1).jpg" },
  { file: "/images/hero-locomotive.webp", title: "Bangladesh Railway train 05.jpg", author: "Wasiul Bahar", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Bangladesh_Railway_train_05.jpg" },
  { file: "/images/hero-platform.webp", title: "Bangladeshi Train 2.jpg", author: "Tufan Mazhar Khan", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Bangladeshi_Train_2.jpg" },
  { file: "/images/station-coxs-bazar.webp", title: "Cox'sBazar Railway Station.jpg", author: "Frameofashik", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Cox%27sBazar_Railway_Station.jpg" },
  { file: "/images/station-sylhet.webp", title: "Sylhet railway station in 2021.01.jpg", author: "CAPTAIN RAJU", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Sylhet_railway_station_in_2021.01.jpg" },
  { file: "/images/station-rajshahi.webp", title: "Busy Rajshahi Railway Station.jpg", author: "S.M.M.Musabbir Uddin", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Busy_Rajshahi_Railway_Station.jpg" },
  { file: "/images/station-khulna.webp", title: "Khulna Railway Station.jpg", author: "Saifulissohel", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Khulna_Railway_Station.jpg" },
  { file: "/images/station-chattogram.webp", title: "Chittagong Rail Station.jpg", author: "Aashaa", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Chittagong_Rail_Station.jpg" },
  { file: "/images/station-kamalapur.webp", title: "Kamalapur Railway Station (2023).jpg", author: "AhnafZarif", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Kamalapur_Railway_Station_(2023).jpg" },
  { file: "/images/padma-bridge-rail.webp", title: "Padma Bridge Rail Link Part.jpg", author: "GucciNuzayer", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Padma_Bridge_Rail_Link_Part.jpg" },
  { file: "/images/coach-window-vendor.webp", title: "Bangladesh Railway 0003.jpg", author: "Sudipta Arka Das", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Bangladesh_Railway_0003.jpg" },
  { file: "/images/station-dhaka-airport.webp", title: "Dhaka Airport Railway Station Morning.jpg", author: "Aashaa", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Dhaka_Airport_Railway_Station_Morning.jpg" },
]
