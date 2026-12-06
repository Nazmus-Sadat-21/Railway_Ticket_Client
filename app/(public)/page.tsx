import { CoachClasses } from "@/components/home/coach-classes"
import { DeparturesSection } from "@/components/home/departures-section"
import { Faq } from "@/components/home/faq"
import { Hero } from "@/components/home/hero"
import { HowItWorks } from "@/components/home/how-it-works"
import { PopularRoutes } from "@/components/home/popular-routes"
import { RolesSection } from "@/components/home/roles-section"
import { stations as demoStations } from "@/lib/data/stations"
import { serverApiFetch } from "@/lib/server-api"
import { dhakaMinutesNow, dhakaTodayIso } from "@/lib/time"
import type { PublicStation, StationOption } from "@/lib/trips"

export default async function HomePage() {
  const todayIso = dhakaTodayIso()
  const nowMinutes = dhakaMinutesNow()

  // Live stations power the search widget. The demo list keeps the page usable if the API is down.
  let stations: StationOption[]
  try {
    const data = await serverApiFetch<{ stations: PublicStation[] }>("/stations")
    stations = data.stations.length ? data.stations : demoStations
  } catch {
    stations = demoStations
  }

  return (
    <>
      <Hero todayIso={todayIso} stations={stations} />
      <DeparturesSection nowMinutes={nowMinutes} />
      <PopularRoutes todayIso={todayIso} stationCodes={stations.map((station) => station.code)} />
      <HowItWorks />
      <CoachClasses />
      <RolesSection />
      <Faq />
    </>
  )
}
