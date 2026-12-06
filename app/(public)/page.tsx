import { CoachClasses } from "@/components/home/coach-classes"
import { DeparturesSection } from "@/components/home/departures-section"
import { Faq } from "@/components/home/faq"
import { Hero } from "@/components/home/hero"
import { HowItWorks } from "@/components/home/how-it-works"
import { PopularRoutes } from "@/components/home/popular-routes"
import { RolesSection } from "@/components/home/roles-section"
import { dhakaMinutesNow, dhakaTodayIso } from "@/lib/time"

export default function HomePage() {
  const todayIso = dhakaTodayIso()
  const nowMinutes = dhakaMinutesNow()

  return (
    <>
      <Hero todayIso={todayIso} />
      <DeparturesSection nowMinutes={nowMinutes} />
      <PopularRoutes todayIso={todayIso} />
      <HowItWorks />
      <CoachClasses />
      <RolesSection />
      <Faq />
    </>
  )
}
