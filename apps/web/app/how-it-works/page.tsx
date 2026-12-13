/**
 * Public how-it-works page — the workflow, once (website standard
 * 2026-12-13: short page, no repeated sections).
 * Static server component: no auth, no database, no session state.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../components/marketing/SiteHeader";
import { BrandMark } from "../../components/brand/BrandMark";
import { SiteFooter } from "../../components/marketing/SiteFooter";
import { CtaBand, NavyBand, SectionHeading } from "../../components/marketing/marketing-ui";
import { WORKFLOW_STEPS } from "../../components/marketing/marketing-content";

export const metadata: Metadata = {
  title: "How it works — INSSNAPP",
  description:
    "The INSSNAPP end-to-end workflow: from management sign up to lease — Management sync, Resident Available NOW, prospect request, resident accept, broker gate, confirmation, showing, completion, Apply / Watch / Decline.",
};

const ENGINE_STATES = [
  "AVAILABLE",
  "REQUESTED",
  "RESIDENT_ACCEPTED",
  "BROKER_GATE",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "OUTCOME",
] as const;

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <NavyBand>
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
            <div className="mb-8 flex justify-center">
              <BrandMark className="h-16 w-16" />
            </div>
            <SectionHeading
              dark
              eyebrow="How it works"
              title="From management sign up to lease"
              intro="Management owns the platform, the leads, and the prospects. Each step hands off cleanly to the next — and the Showing Engine guards every transition."
            />
          </div>
        </NavyBand>

        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <ol className="space-y-4">
            {WORKFLOW_STEPS.map((step, i) => (
              <li
                key={step.title}
                className="flex gap-4 rounded-2xl border border-brand-navy-light/15 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-brand-violet/40 hover:shadow-lg hover:shadow-brand-violet/10"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-brand-violet to-brand-violet-light text-sm font-bold text-white shadow-md shadow-brand-violet/30">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-brand-navy">{step.title}</h3>
                  <p className="mt-1 text-sm text-brand-navy-light">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-10 text-center text-sm text-brand-navy-light">
            One authoritative state machine — portals and mobile apps request
            transitions, the engine approves them:
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {ENGINE_STATES.map((state) => (
              <span
                key={state}
                className="rounded-full bg-brand-violet/10 px-3 py-1.5 font-mono text-xs font-semibold text-brand-violet"
              >
                {state}
              </span>
            ))}
          </div>
        </section>

        <CtaBand
          title="Follow the full workflow live"
          body="The workflow is running in the portal today — sign in to explore the management and Control Center views, or contact us about a pilot."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
