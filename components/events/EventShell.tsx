"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Link } from "@/config/i18n";
import {
  CommunicationChoice,
  EventHero,
  EventTopBar,
  type CommunicationHero,
} from "./EventHero";
import { requestSessionFocus } from "@/lib/events/liveSession";
import { EventFooter } from "./EventFooter";
import { ReputationHero } from "./ReputationHero";
import { EventDetailsModal } from "./EventDetailsModal";
import { NetworkingPrompt } from "@/components/networking/NetworkingPrompt";
import type { EventTabKey } from "@/lib/events/tabs";
import type { PulseEventDetail } from "@/lib/pulse/types";

export interface EventSectionDef {
  key: EventTabKey;
  node: React.ReactNode;
  /** Heading override for the section body (defaults to the tab label). */
  title?: string;
  /** Render the heading as written ("Painéis") instead of in caps. */
  keepTitleCase?: boolean;
}

/**
 * The event micro-site as one continuous page (client 2026-12-02): every
 * section that has content is its own screen, one after the other — the
 * visitor simply scrolls from one to the next, no section buttons. The
 * first screen's buttons (Bilhetes, Programa, Galeria) jump straight to
 * their section; the Galeria is always the last screen.
 */
export function EventShell({
  event,
  sections,
  initialKey,
  logoUrl = null,
  tagline = null,
  conceptNoteUrl = null,
  documentsOnly = false,
  communication = null,
  reputation = null,
}: {
  event: PulseEventDetail;
  sections: EventSectionDef[];
  initialKey?: EventTabKey;
  /** The event's own logo / theme line, from the admin's "Visual do Evento". */
  logoUrl?: string | null;
  tagline?: string | null;
  /** Concept note PDF ("Visual do Evento") — adds "Baixar o Concept note". */
  conceptNoteUrl?: string | null;
  /** The gallery has documents but no photos: its buttons say "Ver documentos". */
  documentsOnly?: boolean;
  /** Set when the admin marked this event as Comunicação — its first
   * screen then shows dates | channels, the description and "Saiba mais". */
  communication?: CommunicationHero | null;
  /** Set when the admin marked this event as Reputação — its first screen
   * is then ReputationHero (logo + name bars, the case on a white card). */
  reputation?: { paragraphs: string[]; detailsHtml: string | null } | null;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const choiceRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("eventTabs");
  const has = (key: EventTabKey) => sections.some((s) => s.key === key);
  const galleryLabel = t(documentsOnly ? "viewDocuments" : "viewGallery");

  const scrollToSection = useCallback((key: EventTabKey) => {
    document
      .getElementById(`seccao-${key}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  /** Handler for a first-screen button, or null when that section is empty. */
  const jump = (key: EventTabKey) =>
    has(key) ? () => scrollToSection(key) : null;

  // `?tab=` (e.g. "Voltar" from a panel's page) lands on that section.
  useEffect(() => {
    if (initialKey) {
      document
        .getElementById(`seccao-${initialKey}`)
        ?.scrollIntoView({ block: "start" });
    }
  }, [initialKey]);

  // Past the cover, the floating "Voltar" goes translucent so it never hides
  // the content under it (client, 2026-11-17).
  const [pastCover, setPastCover] = useState(false);
  useEffect(() => {
    const onScroll = () => setPastCover(window.scrollY > 160);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="flex flex-col">
      {/* Floating "Voltar" (2026-11-17): always on screen, takes the visitor
          out of the event back to the events list on the home page. */}
      <Link
        href="/eventos"
        className={cn(
          "fixed top-[5.75rem] left-7 z-40 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 font-body text-sm font-bold ring-1 backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-brand-red hover:opacity-100 hover:shadow-[0_8px_24px_rgba(0,27,50,0.25)] focus-visible:bg-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:left-11 lg:left-[3.75rem]",
          pastCover
            ? "bg-white/25 text-brand-navy/70 opacity-80 shadow-none ring-brand-navy/10"
            : "bg-white/95 text-brand-navy shadow-[0_8px_24px_rgba(0,27,50,0.25)] ring-brand-navy/10",
        )}
      >
        <ArrowLeft aria-hidden className="h-4 w-4" strokeWidth={2.6} />
        {t("backToEvents")}
      </Link>
      <EventTopBar logoUrl={logoUrl} title={event.title} />
      {reputation?.detailsHtml && detailsOpen && (
        <EventDetailsModal
          title={event.title}
          html={reputation.detailsHtml}
          photo={event.coverUrl}
          closeLabel={t("closeDetails")}
          onClose={() => setDetailsOpen(false)}
        />
      )}
      {reputation ? (
        <ReputationHero
          event={event}
          logoUrl={logoUrl}
          paragraphs={reputation.paragraphs}
          onMoreClick={
            reputation.detailsHtml ? () => setDetailsOpen(true) : null
          }
          onGalleryClick={jump("gallery")}
          galleryLabel={galleryLabel}
        />
      ) : (
        <EventHero
          event={event}
          tagline={tagline}
          conceptNoteUrl={conceptNoteUrl}
          communication={communication}
          onMoreClick={() => {
            if (choiceRef.current) {
              choiceRef.current.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            } else if (sections[0]) {
              scrollToSection(sections[0].key);
            }
          }}
          onProgramClick={jump("program")}
          onTicketsClick={jump("tickets")}
          onGalleryClick={jump("gallery")}
          galleryLabel={galleryLabel}
          onSessionClick={
            has("program")
              ? (key) => {
                  scrollToSection("program");
                  // ask the Programa to switch day, scroll to the session and
                  // highlight it
                  requestSessionFocus(key);
                }
              : null
          }
        />
      )}

      {communication && (
        <div ref={choiceRef} className="scroll-mt-[4.5rem]">
          <CommunicationChoice
            event={event}
            channels={communication.channels}
            onProgramsClick={jump("program")}
            onGalleryClick={jump("gallery")}
            galleryLabel={galleryLabel}
          />
        </div>
      )}

      <NetworkingPrompt
        eventId={event.id}
        scheduleDates={event.scheduleDates}
        onGoToAgenda={() => scrollToSection("program")}
      />

      {/* Every section with content, one screen after the other. Same side
          gutters as the hero card above (px-4 / sm:px-6 / lg:px-10). */}
      {sections.map((s) => (
        <section
          key={s.key}
          id={`seccao-${s.key}`}
          className="flex scroll-mt-2 flex-col px-4 pt-2 pb-5 sm:px-6 sm:pt-3 sm:pb-7 lg:px-10 lg:pb-8"
        >
          {/* Already in the visitor's language (messages/*.json): kept away from
              Google's page translation, which mangled "Partenaires et Soutiens"
              into "soutiens-gorge" on /fr (2026-12-22). */}
          <h2
            translate="no"
            className={cn(
              "self-start border-b-[1.5px] border-brand-red pb-2 font-body text-2xl leading-none font-bold tracking-tight text-brand-navy sm:text-4xl lg:text-5xl",
              // Section names render in caps (GALERIA); a custom heading
              // ("Painéis") keeps its own casing, with the rule running on.
              s.keepTitleCase ? "pr-14" : "uppercase",
            )}
          >
            {s.title ?? t(s.key)}
          </h2>
          <div className="mt-4 min-w-0 sm:mt-5">{s.node}</div>
        </section>
      ))}

      <EventFooter />
    </div>
  );
}
