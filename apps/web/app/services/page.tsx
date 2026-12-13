/**
 * Public services page — the service list, once (website standard
 * 2026-12-13: short page, no repeated sections).
 * Static server component: no auth, no database, no session state.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../components/marketing/SiteHeader";
import { BrandMark } from "../../components/brand/BrandMark";
import { SiteFooter } from "../../components/marketing/SiteFooter";
import { Card, CheckList, CtaBand, NavyBand, SectionHeading } from "../../components/marketing/marketing-ui";
import { SERVICE_CARDS } from "../../components/marketing/marketing-content";

export const metadata: Metadata = {
  title: "Services — INSSNAPP",
  description:
    "All INSSNAPP services: Showing Engine coordination, management and Control Center portals, resident, prospect, and broker mobile experiences.",
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <NavyBand>
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-8 flex justify-center">
              <BrandMark className="h-16 w-16" />
            </div>
            <SectionHeading
              dark
              eyebrow="Services"
              title="All services, one coordinated platform"
              intro="A real-time leasing coordination layer for occupied residential units, being built for the pilot — management remains the system of record for property and unit eligibility throughout."
            />
          </div>
        </NavyBand>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-5 md:grid-cols-2">
            {SERVICE_CARDS.map((service) => (
              <Card key={service.title} title={service.title}>
                <p>{service.detail}</p>
                <CheckList items={service.bullets} />
              </Card>
            ))}
          </div>
        </section>

        <CtaBand
          title="See the services in action"
          body="Sign in to the portal or contact us to discuss a pilot of the INSSNAPP services."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
