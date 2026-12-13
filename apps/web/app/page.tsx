/**
 * Public landing page — short by design (website standard 2026-12-13):
 * hero + three doors to the topic pages. Workflow, roles, and services
 * live once, on their own pages — never repeated here.
 * Fully static server component: no auth, no database, no session state.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../components/marketing/SiteHeader";
import { BrandMark } from "../components/brand/BrandMark";
import { SiteFooter } from "../components/marketing/SiteFooter";
import { CtaBand, NavyBand } from "../components/marketing/marketing-ui";

export const metadata: Metadata = {
  title: "INSSNAPP — Resident-Powered Leasing Infrastructure",
  description:
    "The Missing Tile in real-time occupied-unit showing coordination. End-to-end workflow from management sign-up to lease.",
};

const DOORS = [
  {
    href: "/how-it-works",
    title: "How it works",
    detail:
      "From management sign up to lease — resident Available NOW, prospect request, broker gate, showing, outcome.",
  },
  {
    href: "/roles",
    title: "Roles",
    detail:
      "Management, Control Center, resident, prospect, and broker — five purpose-built experiences.",
  },
  {
    href: "/services",
    title: "Services",
    detail:
      "The Showing Engine, the web portals, and the mobile experiences built for occupied-unit leasing.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
        <NavyBand>
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:py-20">
            <BrandMark className="mx-auto h-16 w-16" />
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-brand-violet-light/40 bg-white/5 px-3 py-1 text-xs font-semibold text-brand-violet-light">
              In development — preparing for pilot
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Resident-Powered{" "}
              <span className="bg-gradient-to-r from-brand-violet-light to-brand-violet bg-clip-text text-transparent">
                Leasing Infrastructure
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
              The Missing Tile™ in real-time occupied-unit showing
              coordination. INSSNAPP coordinates resident availability,
              prospect requests, optional broker participation, and showing
              status — while property management stays the system of record.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="/login"
                className="rounded-xl bg-gradient-to-r from-brand-violet to-brand-violet-light px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-violet/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-violet/40 hover:brightness-110"
              >
                Sign in
              </a>
              <a
                href="/how-it-works"
                className="rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-brand-violet-light/60 hover:bg-white/10"
              >
                See how it works
              </a>
            </div>
          </div>
        </NavyBand>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-3">
            {DOORS.map((door) => (
              <a
                key={door.href}
                href={door.href}
                className="group relative overflow-hidden rounded-2xl border border-brand-navy-light/15 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-violet/15"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-violet to-brand-violet-light"
                />
                <h2 className="text-lg font-semibold text-brand-navy">
                  {door.title}{" "}
                  <span aria-hidden="true" className="text-brand-violet transition group-hover:translate-x-0.5 inline-block">
                    →
                  </span>
                </h2>
                <p className="mt-2 text-sm text-brand-navy-light">{door.detail}</p>
              </a>
            ))}
          </div>
        </section>

        <CtaBand
          title="Coordinating occupied-unit showings?"
          body="INSSNAPP is being built for management teams running occupied-unit leasing — sign in to the portal or contact us to discuss a pilot."
        />
      </main>

      <SiteFooter />
    </div>
  );
}
