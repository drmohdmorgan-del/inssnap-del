/**
 * Terms of use — static server component.
 * The location terms match the built consent model and the privacy
 * notice: broker and prospect only, confirmed-showing window only,
 * both-sides consent, residents never tracked.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../../components/marketing/SiteHeader";
import { SiteFooter } from "../../../components/marketing/SiteFooter";
import { BrandMark } from "../../../components/brand/BrandMark";
import { NavyBand, SectionHeading } from "../../../components/marketing/marketing-ui";

export const metadata: Metadata = {
  title: "Terms — INSSNAPP",
  description:
    "The terms for using INSSNAPP, including consent-only live location during a confirmed showing.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export default function TermsPage() {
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
              eyebrow="Legal"
              title="Terms of use"
              intro="The agreement for using INSSNAPP, in plain language. Last updated December 23, 2026."
            />
          </div>
        </NavyBand>

        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <Section title="The service">
            <p>
              INSSNAPP coordinates showings of occupied homes: a prospect
              requests a visit, the resident and the office respond, and a
              broker may be assigned. INSSNAPP is a product of IEC, Inc.
              (International Empire Consultants, Inc.). The platform is in
              development and pilot testing, and features may change during the
              pilot.
            </p>
          </Section>

          <Section title="Your account">
            <p>
              Keep your sign-in details to yourself and use the account issued
              to you. Give accurate information, and tell us if your account is
              used without your permission.
            </p>
          </Section>

          <Section title="Live location">
            <p>
              Live location is optional. Only the broker and the prospect
              assigned to a showing may share a location, only while the
              showing is confirmed or in progress, and only after explicit
              consent in the app. Each party is visible to the other only when
              both consented to that showing. Property management and the
              INSSNAPP team see a participant only under the same both-sides
              consent.
            </p>
            <p>
              Residents are never tracked, and no resident location is
              collected, stored, or shown. Only the latest position is stored,
              with no location history, and stopping deletes it at once. A
              position older than 120 seconds is shown as stale and carries no
              arrival estimate.
            </p>
            <p>
              Arrival estimates are guidance, not a promise. They come from the
              OSRM routing service when it answers and from a straight-line
              estimate when it does not, and the source is labeled on screen.
              Do not use the map while driving.
            </p>
          </Section>

          <Section title="Fair use">
            <p>
              Use INSSNAPP only for lawful leasing coordination. Do not try to
              reach another organization&apos;s records, another person&apos;s
              location, or any part of the platform your role does not open to
              you.
            </p>
          </Section>

          <Section title="Questions">
            <p>
              Write to{" "}
              <a
                href="mailto:info@inssnapp.com"
                className="font-semibold text-brand-violet hover:text-brand-violet-light"
              >
                info@inssnapp.com
              </a>{" "}
              with questions about these terms. Our{" "}
              <a
                href="/legal/privacy"
                className="font-semibold text-brand-violet hover:text-brand-violet-light"
              >
                privacy notice
              </a>{" "}
              explains how information is handled.
            </p>
          </Section>

          <div className="mt-14 border-t border-slate-200 pt-10" lang="es">
            <h2 className="text-2xl font-bold text-slate-900">Términos de uso</h2>
            <p className="mt-2 text-sm text-slate-500">
              El acuerdo para usar INSSNAPP, en lenguaje claro. Última
              actualización: 23 de diciembre de 2026.
            </p>

            <Section title="El servicio">
              <p>
                INSSNAPP coordina visitas a viviendas ocupadas: un interesado
                solicita una visita, el residente y la oficina responden, y se
                puede asignar un agente. INSSNAPP es un producto de IEC, Inc.
                (International Empire Consultants, Inc.). La plataforma está en
                desarrollo y en pruebas piloto, y las funciones pueden cambiar
                durante el piloto.
              </p>
            </Section>

            <Section title="Su cuenta">
              <p>
                Guarde sus datos de acceso y use la cuenta emitida a su nombre.
                Dé información exacta y avísenos si su cuenta se usa sin su
                permiso.
              </p>
            </Section>

            <Section title="Ubicación en vivo">
              <p>
                La ubicación en vivo es opcional. Solo el agente y el
                interesado asignados a una visita pueden compartir su
                ubicación, solo mientras la visita esté confirmada o en curso,
                y solo después de dar su consentimiento explícito en la
                aplicación. Cada parte es visible para la otra solo cuando
                ambas dieron su consentimiento para esa visita. La
                administración y el equipo de INSSNAPP ven a un participante
                solo con ese mismo consentimiento de ambas partes.
              </p>
              <p>
                Los residentes nunca son rastreados, y no se recoge, no se
                guarda y no se muestra ninguna ubicación de un residente. Solo
                se guarda la posición más reciente, sin historial de
                ubicaciones, y al detener se elimina de inmediato. Una posición
                con más de 120 segundos se muestra como sin actualizar y no
                lleva estimación de llegada.
              </p>
              <p>
                Las estimaciones de llegada son una guía, no una promesa.
                Vienen del servicio de rutas OSRM cuando responde y de una
                estimación en línea recta cuando no responde, y la fuente se
                indica en pantalla. No use el mapa mientras conduce.
              </p>
            </Section>

            <Section title="Uso justo">
              <p>
                Use INSSNAPP solo para coordinar arrendamientos de forma
                legal. No intente llegar a los registros de otra organización,
                a la ubicación de otra persona ni a ninguna parte de la
                plataforma que su rol no le abre.
              </p>
            </Section>

            <Section title="Preguntas">
              <p>
                Escriba a{" "}
                <a
                  href="mailto:info@inssnapp.com"
                  className="font-semibold text-brand-violet hover:text-brand-violet-light"
                >
                  info@inssnapp.com
                </a>{" "}
                con preguntas sobre estos términos. Nuestro{" "}
                <a
                  href="/legal/privacy"
                  className="font-semibold text-brand-violet hover:text-brand-violet-light"
                >
                  aviso de privacidad
                </a>{" "}
                explica cómo se maneja la información.
              </p>
            </Section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
