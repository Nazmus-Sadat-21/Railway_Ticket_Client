import { Mail, PhoneCall } from "lucide-react"

import { SectionHeading } from "@/components/home/section-heading"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { site } from "@/lib/site"

const faqs = [
  {
    q: "How far ahead can I buy a ticket?",
    a: `Tickets open ${site.rules.advanceBookingDays} days before the journey date. During Eid the sale dates can change, and we post them on this page.`,
  },
  {
    q: "How many seats can I book at once?",
    a: `Up to ${site.rules.maxSeatsPerBooking} seats in one booking. Give each passenger's name and phone number before you pay.`,
  },
  {
    q: "What happens to my seats while I pay?",
    a: `They are held for you for ${site.rules.holdMinutes} minutes and nobody else can take them. If the time runs out before payment completes, the seats go back on sale and you can try again.`,
  },
  {
    q: "Can I book part of a route?",
    a: "Yes. Choose any two stations the train stops at. A seat sold from Dhaka to Airport can be sold again from Airport onwards, so short trips find seats too.",
  },
  {
    q: "Do I need my NID to book?",
    a: "No. You need an account with your email and a Bangladeshi mobile number. Carry a photo ID when you travel in case staff ask for it.",
  },
  {
    q: "How do refunds work?",
    a: "Cancel from My bookings before the train leaves. The earlier you cancel, the more you get back; the service charge is not refunded. If the railway cancels a train, you get the full fare back automatically.",
  },
]

export function Faq() {
  return (
    <section id="help" aria-labelledby="help-title" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div>
          <SectionHeading id="help-title" bn="সাধারণ জিজ্ঞাসা" title="Before you travel">
            <p>Answers to what passengers ask most. Still stuck? Write or call us.</p>
          </SectionHeading>
          <ul className="mt-8 space-y-3">
            <li>
              <a
                href={`mailto:${site.supportEmail}`}
                className="inline-flex items-center gap-3 rounded-lg font-medium hover:text-coach"
              >
                <span className="grid size-10 place-items-center rounded-full bg-secondary text-coach">
                  <Mail className="size-4" />
                </span>
                {site.supportEmail}
              </a>
            </li>
            <li>
              <a
                href={`tel:${site.supportPhone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center gap-3 rounded-lg font-medium hover:text-coach"
              >
                <span className="grid size-10 place-items-center rounded-full bg-secondary text-coach">
                  <PhoneCall className="size-4" />
                </span>
                {site.supportPhone}
              </a>
            </li>
          </ul>
        </div>

        <Accordion className="border-t border-border">
          {faqs.map((item) => (
            <AccordionItem key={item.q} value={item.q} className="border-b border-border">
              <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
