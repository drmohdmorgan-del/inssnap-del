/**
 * Privacy notice — static server component.
 * The location section describes the consent model exactly as built:
 * broker and prospect only, confirmed-showing window only, both-sides
 * consent to be seen, latest position only, residents never tracked.
 */

import type { Metadata } from "next";
import { SiteHeader } from "../../../components/marketing/SiteHeader";
import { SiteFooter } from "../../../components/marketing/SiteFooter";
import { BrandMark } from "../../../components/brand/BrandMark";
import { NavyBand, SectionHeading } from "../../../components/marketing/marketing-ui";

export const metadata: Metadata = {
  title: "Privacy — INSSNAPP",
  description:
    "How INSSNAPP handles your information, including consent-only live location during a confirmed showing.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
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
              title="Privacy"
              intro="What we collect, why we collect it, and the choices you keep. Last updated December 23, 2026."
            />
          </div>
        </NavyBand>

        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <Section title="Account and showing information">
            <p>
              We keep the account details you give us, such as your name, email
              address, and role, and the records a showing needs: the unit, the
              people assigned to it, its state, and its outcome. Property
              managers see their own organization. The INSSNAPP team can see
              platform records to run and support the service.
            </p>
          </Section>

          <Section title="Live location during a showing">
            <p>
              Live location is off unless you turn it on. Only the broker and
              the prospect assigned to a showing can share a location, and only
              while that showing is confirmed or in progress. Sharing starts
              with your explicit consent in the app and your device permission,
              and it stops when you tap stop, when you close the sharing
              screen, or when the showing ends.
            </p>
            <p>
              You are seen only when both sides consented to the same showing:
              the broker sees the prospect, and the prospect sees the broker.
              Property management and the INSSNAPP team see a participant only
              under that same both-sides consent. Nobody else receives your
              position.
            </p>
            <p>
              We store only your latest position for that showing. We do not
              keep a location history. Stopping deletes the stored position at
              once. A position older than 120 seconds is shown as stale, with
              its age, and carries no arrival estimate.
            </p>
            <p>
              Residents are never tracked. The platform does not collect,
              store, or show a resident location at any time.
            </p>
            <p>
              Arrival estimates come from the OSRM routing service when it
              answers, and from a straight-line estimate when it does not. The
              source is labeled on screen either way. Your coordinates are
              sent to OSRM only to calculate that route.
            </p>
          </Section>

          <Section title="What we do not do">
            <p>
              We do not sell personal information. We do not share a live
              position with advertisers or data brokers. Demo and test data on
              this platform is synthetic and labeled as such.
            </p>
          </Section>

          <Section title="Your choices">
            <p>
              You can decline location sharing and still complete a showing.
              You can stop sharing at any time, and stopping deletes the stored
              position. For questions about your information, write to{" "}
              <a
                href="mailto:info@inssnapp.com"
                className="font-semibold text-brand-violet hover:text-brand-violet-light"
              >
                info@inssnapp.com
              </a>
              .
            </p>
          </Section>

          <div className="mt-14 border-t border-slate-200 pt-10" lang="es">
            <h2 className="text-2xl font-bold text-slate-900">Privacidad</h2>
            <p className="mt-2 text-sm text-slate-500">
              Qué información guardamos, por qué la guardamos y las decisiones
              que usted conserva. Última actualización: 23 de diciembre de 2026.
            </p>

            <Section title="Cuenta y visitas">
              <p>
                Guardamos los datos de cuenta que usted nos da, como su nombre,
                su correo electrónico y su rol, y los registros que una visita
                necesita: la unidad, las personas asignadas, su estado y su
                resultado. La administración ve su propia organización. El
                equipo de INSSNAPP puede ver los registros de la plataforma
                para operar el servicio y dar soporte.
              </p>
            </Section>

            <Section title="Ubicación en vivo durante una visita">
              <p>
                La ubicación en vivo está apagada hasta que usted la activa.
                Solo el agente y el interesado asignados a una visita pueden
                compartir su ubicación, y solo mientras esa visita esté
                confirmada o en curso. Compartir comienza con su
                consentimiento explícito en la aplicación y el permiso de su
                dispositivo, y se detiene cuando usted toca detener, cuando
                cierra la pantalla de ubicación o cuando la visita termina.
              </p>
              <p>
                Usted es visible solo cuando ambas partes dieron su
                consentimiento para la misma visita: el agente ve al
                interesado y el interesado ve al agente. La administración y
                el equipo de INSSNAPP ven a un participante solo con ese mismo
                consentimiento de ambas partes. Nadie más recibe su posición.
              </p>
              <p>
                Guardamos solo su posición más reciente para esa visita. No
                guardamos un historial de ubicaciones. Al detener, la posición
                guardada se elimina de inmediato. Una posición con más de 120
                segundos se muestra como sin actualizar, con su antigüedad, y
                no lleva estimación de llegada.
              </p>
              <p>
                Los residentes nunca son rastreados. La plataforma no recoge,
                no guarda y no muestra la ubicación de un residente en ningún
                momento.
              </p>
              <p>
                Las estimaciones de llegada vienen del servicio de rutas OSRM
                cuando responde, y de una estimación en línea recta cuando no
                responde. La fuente se indica en pantalla en ambos casos. Sus
                coordenadas se envían a OSRM solo para calcular esa ruta.
              </p>
            </Section>

            <Section title="Lo que no hacemos">
              <p>
                No vendemos información personal. No compartimos una posición
                en vivo con anunciantes ni con intermediarios de datos. Los
                datos de demostración y de prueba en esta plataforma son
                sintéticos y están marcados como tales.
              </p>
            </Section>

            <Section title="Sus decisiones">
              <p>
                Usted puede rechazar compartir su ubicación y aun así completar
                una visita. Puede dejar de compartir en cualquier momento, y
                al hacerlo se elimina la posición guardada. Para preguntas
                sobre su información, escriba a{" "}
                <a
                  href="mailto:info@inssnapp.com"
                  className="font-semibold text-brand-violet hover:text-brand-violet-light"
                >
                  info@inssnapp.com
                </a>
                .
              </p>
            </Section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
