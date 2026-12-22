import type { Metadata } from "next";
import { SiteHeader } from "../components/marketing/SiteHeader";
import { BrandMark } from "../components/brand/BrandMark";
import { SiteFooter } from "../components/marketing/SiteFooter";
import { CtaBand, NavyBand } from "../components/marketing/marketing-ui";

export const metadata: Metadata = {
  title: "INSSNAPP — Real Estate · Auto · Labor",
  description:
    "INSSNAPP brings together three services that are still being built and piloted: showing coordination for occupied rental units, an operating system for limo companies, and job matching for labor and local services.",
};

const SERVICES = [
  {
    id: "real-estate",
    badge: "In development, getting ready for a pilot",
    title: "INSSNAPP Real Estate",
    detail:
      "Resident-Powered Leasing Infrastructure (The Missing Tile™) coordinates showings of occupied rental units. A resident marks the unit Available NOW when a tour is acceptable, a prospect asks to see it, and a broker can be brought in if the building requires one. The visit and its outcome are recorded, while property management remains the system of record.",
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
    badge: "Pilot coming soon",
    title: "INSSNAPP Auto",
    detail:
      "An operating system built for limo and black-car companies, covering booking and dispatch, an app for drivers, a page for clients, legal-document checks, and reports. The company keeps its own clients, cars, drivers, pricing, and money. It will eventually live at auto.inssnapp.com.",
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
      "Job matching for labor and local services. A consumer posts a job, verified providers reply, and the work is tracked until it is done. It will eventually live at labor.inssnapp.com.",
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
              Estate (Bienes raíces), Auto, or Labor (Trabajo).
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
          title="Built one service at a time"
          body="We are building and piloting Real Estate, Auto, and Labor in stages, not all at once. If you would like to talk about a pilot, get in touch."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
