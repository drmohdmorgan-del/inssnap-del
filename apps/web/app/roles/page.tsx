/**
 * Public roles page — the five role experiences, once (website standard
 * 2026-12-13: short page, no repeated sections).
 * Static server component: no auth, no database, no session state.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../components/marketing/SiteHeader";
import { BrandMark } from "../../components/brand/BrandMark";
import { SiteFooter } from "../../components/marketing/SiteFooter";
import { Card, CheckList, CtaBand, NavyBand, SectionHeading } from "../../components/marketing/marketing-ui";
import { MOBILE_NOTE, ROLE_CARDS } from "../../components/marketing/marketing-content";

export const metadata: Metadata = {
  title: "Roles — INSSNAPP",
  description:
    "The five INSSNAPP roles: Management, Control Center / Super Admin, Resident, Prospect, and Broker — and what each gets.",
};

export default function RolesPage() {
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
              eyebrow="Roles"
              title="A different view for each role"
              intro="Nobody needs to see everything. Operations teams work in web portals, while residents, prospects, and brokers use mobile views built around their part of the showing."
            />
          </div>
        </NavyBand>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-5 md:grid-cols-2">
            {ROLE_CARDS.map((role) => (
              <Card key={role.role} title={role.role}>
                <p className="mb-1">
                  <span className="inline-block rounded-full bg-brand-violet/10 px-2.5 py-0.5 text-xs font-semibold text-brand-violet">
                    {role.platform}
                  </span>
                </p>
                <p className="font-medium text-brand-navy-light">{role.headline}</p>
                <CheckList items={role.bullets} />
              </Card>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-3xl text-center text-sm text-brand-navy-light">
            {MOBILE_NOTE}
          </p>
        </section>

        <CtaBand
          title="Which role fits you?"
          body="Sign in to the portal for the management and Control Center views, or contact us to discuss a pilot and the mobile experiences."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
