import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/config/i18n";
import { buildMetadata } from "@/lib/seo";
import { personSchema, servicesSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { services } from "@/content/services";
import { team } from "@/content/team";
import { ScrollThread } from "@/components/showcase/ScrollThread";
import { ThreadStation } from "@/components/showcase/ThreadStation";
import { ShowcaseHero } from "@/components/showcase/ShowcaseHero";
import { NumbersStation } from "@/components/showcase/NumbersStation";
import { ServicesOrbit } from "@/components/showcase/ServicesOrbit";
import Image from "next/image";
import { Intro } from "@/components/about/Intro";
import { MissionVision } from "@/components/about/MissionVision";
import { History } from "@/components/about/History";
import { Team } from "@/components/about/Team";
import { ContactSection } from "@/components/onepage/ContactSection";
import { Partners } from "@/components/home/Partners";
import { CTA } from "@/components/home/CTA";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.home" });
  return buildMetadata({
    locale: locale as Locale,
    path: "",
    title: t("title"),
    description: t("description"),
  });
}

/** Wrapper giving each screen its anchor id + the sticky header offset. */
function Anchor({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-20 ${className ?? ""}`}>
      {children}
    </section>
  );
}

/**
 * The whole site on one scrolling page. Order set by the client
 * (2026-12-14): #inicio hero → #impacto numbers → #sobre-nos (intro,
 * missão/visão/valores) → #o-que-fazemos → história → #equipa (with "Vamos
 * conversar") → #contacto → parceiros + CTA → footer.
 * Eventos and the Galeria have their own page, /eventos (client 2026-12-14).
 * Hero and "O que fazemos" change state on their own, in place; scroll only
 * ever moves between screens and is never held.
 */
export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tServices, tMembers] = await Promise.all([
    getTranslations({ locale, namespace: "services.items" }),
    getTranslations({ locale, namespace: "team.members" }),
  ]);
  const serviceList = services.map((s) => ({
    title: tServices(`${s.id}.title`),
    description: tServices(`${s.id}.description`),
  }));

  return (
    <ScrollThread>
      <JsonLd data={servicesSchema(serviceList)} />
      {team.map((member) => (
        <JsonLd key={member.id} data={personSchema(member, tMembers(`${member.id}.role`))} />
      ))}

      <Anchor id="inicio">
        <ThreadStation>
          <ShowcaseHero />
        </ThreadStation>
      </Anchor>

      <Anchor id="impacto">
        <ThreadStation>
          <NumbersStation />
        </ThreadStation>
      </Anchor>

      <Anchor id="sobre-nos">
        {/* Client mocks 2026-11-29: the intro is a navy card on white; then
            Missão/Visão/Valores sit on the event group photo under a deep
            navy veil — under the one "Sobre nós" heading (2026-12-01). */}
        <Intro />
        <div className="relative isolate overflow-clip bg-[#1f2340]">
          <Image
            src="/images/about/intro-evento.png"
            alt=""
            fill
            sizes="100vw"
            // the PNG has white rounded corners baked in — scale past them
            className="-z-10 scale-110 object-cover"
          />
          <span aria-hidden className="absolute inset-0 -z-10 bg-[#1f2340]/[0.88]" />
          <MissionVision />
        </div>
      </Anchor>

      <Anchor id="o-que-fazemos">
        <ThreadStation>
          <ServicesOrbit />
        </ThreadStation>
      </Anchor>

      <History />

      <Anchor id="equipa">
        <Team />
      </Anchor>

      <Anchor id="contacto" className="bg-white">
        <ContactSection />
      </Anchor>

      <Partners />
      <CTA />
    </ScrollThread>
  );
}
