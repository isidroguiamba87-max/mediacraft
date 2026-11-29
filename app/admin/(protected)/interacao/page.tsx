import { headers } from "next/headers";
import { getEvent, getPublicEvents } from "@/lib/pulse/endpoints";
import { listRoomsAdmin, type AdminRoom } from "@/lib/supabase/panelRoom";
import { routing } from "@/config/i18n";
import { siteConfig } from "@/config/site.config";
import { EventPicker } from "@/components/admin/EventPicker";
import { RoomForm } from "@/components/admin/panelRoom/RoomForm";
import { RoomCard } from "@/components/admin/panelRoom/RoomCard";

/**
 * "Interação" (2026-11-29) — panelists' conversations per event. The admin
 * creates as many as needed, each with its own link, audience (whole event
 * or one panel), seat limit, open window and contact for "group full";
 * below, every conversation with who is inside and what was said.
 */
export default async function AdminPanelRoomPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  const { eventId } = await searchParams;
  const { events } = await getPublicEvents({ status: "all" });

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-navy">Interação dos painelistas</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate">
        Crie as conversas que precisar para cada evento — para todo o evento, para um painel, com ou sem limite de
        pessoas e com horário. Cada conversa tem o seu link privado: só quem o tem entra, e quando os lugares acabam
        quem chegar depois vê “Grupo cheio” com o contacto dos organizadores.
      </p>

      <div className="mt-6">
        <EventPicker
          events={events.map((e) => ({ id: e.id, title: e.title }))}
          selectedEventId={eventId}
          basePath="/admin/interacao"
        />
      </div>

      {eventId && <EventRooms eventId={eventId} />}
    </div>
  );
}

async function EventRooms({ eventId }: { eventId: string }) {
  const [rooms, { event }] = await Promise.all([
    listRoomsAdmin(eventId).catch((): AdminRoom[] | null => null),
    getEvent(eventId),
  ]);

  // Panels from the event's programme, for "Um painel específico".
  const sections = event?.sections ?? [];
  const sessions = [
    ...new Set(
      sections.flatMap((sec) =>
        sec.sessions
          .filter((s) => s.title?.trim())
          .map((s) => (sections.length > 1 && sec.title ? `${sec.title} — ${s.title.trim()}` : s.title.trim())),
      ),
    ),
  ];

  // Full public URL: the request's own host in development, the site URL otherwise.
  const h = await headers();
  const host = h.get("host");
  const origin = host && /localhost|127\.0\.0\.1/.test(host) ? `http://${host}` : siteConfig.url;
  const linkFor = (token: string) => `${origin}/${routing.defaultLocale}/eventos/${eventId}/interacao/${token}`;
  const defaultPhone = siteConfig.contact.phones[0];

  return (
    <div className="mt-6 flex max-w-3xl flex-col gap-6">
      <details className="group rounded-brand border border-line bg-paper p-5" open={rooms?.length === 0}>
        <summary className="cursor-pointer list-none font-display text-lg text-brand-navy">
          <span className="mr-2 inline-block text-brand-red transition-transform group-open:rotate-45">+</span>
          Nova conversa
        </summary>
        <div className="mt-4">
          <RoomForm eventId={eventId} sessions={sessions} defaultPhone={defaultPhone} />
        </div>
      </details>

      {rooms === null ? (
        <p className="rounded-brand border border-line bg-paper p-5 text-sm text-slate">
          Não foi possível ler as conversas. Confirme que o SQL das salas
          (supabase/migrations/2026-11-29_panel_rooms.sql) já foi corrido no Supabase.
        </p>
      ) : rooms.length === 0 ? (
        <p className="text-sm text-slate">Este evento ainda não tem conversas.</p>
      ) : (
        <>
          <h2 className="font-display text-lg text-brand-navy">
            Conversas <span className="text-sm text-slate">· {rooms.length}</span>
          </h2>
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              url={linkFor(room.token)}
              state={room.state}
              sessions={sessions}
              defaultPhone={defaultPhone}
            />
          ))}
        </>
      )}
    </div>
  );
}
