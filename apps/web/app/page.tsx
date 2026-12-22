import type { Metadata } from "next";
import { SiteHeader } from "../components/marketing/SiteHeader";
import { BrandMark } from "../components/brand/BrandMark";
import { SiteFooter } from "../components/marketing/SiteFooter";
import { CtaBand, NavyBand } from "../components/marketing/marketing-ui";

export const metadata: Metadata = {
  title: "INSSNAPP — Real Estate · Auto · Labor",
  description:
    "Three services sit under the INSSNAPP name, and all three are still being built and piloted: showings for occupied rental units, software for limo companies, and matching for labor and local services.",
};

const SERVICES = [
  {
    id: "real-estate",
    badge: "In development",
    title: "INSSNAPP Real Estate",
    detail:
      "Resident-Powered Leasing Infrastructure (The Missing Tile™) is how showings work in a home someone still lives in. The resident marks the unit Available NOW when a tour is acceptable; a prospect asks to see it; a broker joins only if the building requires one. The visit and how it ended are recorded, and property management stays the system of record.",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/roles", label: "Roles" },
      { href: "/services", label: "Services" },
      { href: "/signup", label: "Sign up" },
      { href: "/login", label: "Sign in" },
    ],
  },
  {
    id: "auto",
    badge: "In pilot testing",
    title: "INSSNAPP Auto",
    detail:
      "Software for limo and black-car companies: bookings and dispatch, an app drivers carry, a page clients book from, legal-document checks, and reports. Clients, cars, drivers, pricing, and money all stay the company's own.",
    links: [
      { href: "https://insnapp-auto-inssnapp.vercel.app", label: "Open Auto" },
      { href: "https://insnapp-auto-inssnapp.vercel.app/signup", label: "Company sign-up" },
      { href: "https://insnapp-auto-inssnapp.vercel.app/login", label: "Sign in" },
    ],
  },
  {
    id: "labor",
    badge: "In development and pilot testing",
    title: "INSSNAPP Labor",
    detail:
      "Someone posts a job, verified providers answer, and the work is followed until it is finished.",
    links: [
      { href: "https://insnap-job-engine.vercel.app", label: "Open Labor" },
      { href: "https://insnap-job-engine.vercel.app/consumer", label: "Post a job" },
      { href: "https://insnap-job-engine.vercel.app/provider", label: "Provider sign in" },
    ],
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
              Still in development and pilot testing
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              INSSNAPP —{" "}
              <span className="bg-gradient-to-r from-brand-violet-light to-brand-violet bg-clip-text text-transparent">
                Real Estate · Auto · Labor
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
              INSSNAPP includes three different services, each with its own
              sign-up and sign-in. Pick the one you came for: Real
              Estate, Auto, or Labor.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href="#real-estate" className="rounded-xl bg-gradient-to-r from-brand-violet to-brand-violet-light px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110">Real Estate</a>
              <a href="#auto" className="rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/10">Auto</a>
              <a href="#labor" className="rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/10">Labor</a>
            </div>
          </div>
        </NavyBand>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-5 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <article key={s.id} id={s.id} className="relative overflow-hidden rounded-2xl border border-brand-navy-light/15 bg-white p-6 shadow-sm">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-violet to-brand-violet-light" />
                <p className="text-xs font-semibold text-brand-violet">{s.badge}</p>
                <h2 className="mt-2 text-xl font-semibold text-brand-navy">{s.title}</h2>
                <p className="mt-2 text-sm text-brand-navy-light">{s.detail}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {s.links.map((l) => (
                    <a key={l.href + l.label} href={l.href} className="rounded-lg border border-brand-navy-light/20 px-3 py-1.5 text-sm font-medium text-brand-navy transition hover:bg-brand-violet/10">
                      {l.label} →
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-brand-navy-light">
            Questions? Write to{" "}
            <a href="mailto:info@inssnapp.com" className="font-medium text-brand-violet">info@inssnapp.com</a>
            {". INSSNAPP is a product of IEC, Inc."}
          </p>
        </section>

        <CtaBand
          title="Where things stand"
          body="Real Estate, Auto, and Labor are being built and piloted in stages — not everything at once. Thinking about a pilot? Get in touch."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
