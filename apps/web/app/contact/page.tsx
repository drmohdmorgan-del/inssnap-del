/**
 * Public contact-us landing page.
 * Static server component: no auth, no database, no session state.
 * The form posts to /api/contact (ContactForm, client component).
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../components/marketing/SiteHeader";
import { SiteFooter } from "../../components/marketing/SiteFooter";
import { BrandMark } from "../../components/brand/BrandMark";
import { Card, NavyBand, SectionHeading } from "../../components/marketing/marketing-ui";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact us — INSSNAPP",
  description:
    "Questions about a pilot or a partnership? Write to the INSSNAPP team.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <NavyBand>
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-6 flex justify-center">
              <BrandMark className="h-16 w-16" />
            </div>
            <SectionHeading
              dark
              eyebrow="Contact"
              title="Talk to the INSSNAPP team"
              intro="Thinking about a pilot, or not sure INSSNAPP fits your buildings? Send a note — a person reads it, and a person writes back."
            />
          </div>
        </NavyBand>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <ContactForm />
            </div>
            <div className="flex flex-col gap-5 lg:col-span-2">
              <Card title="Email us directly">
                <p>
                  Prefer email? Write to us at{" "}
                  <a
                    href="mailto:info@inssnapp.com"
                    className="font-semibold text-brand-violet hover:text-brand-violet-light"
                  >
                    info@inssnapp.com
                  </a>
                  .
                </p>
              </Card>
              <Card title="What happens next">
                <p>
                  Your note lands with the INSSNAPP team, not in an autoresponder queue. Expect a reply within one business day, usually sooner.
                </p>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
