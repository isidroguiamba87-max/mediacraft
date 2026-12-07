"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { ImagePlus, Video } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ImagePicker } from "@/components/admin/shared/ImagePicker";
import { uploadImagesAction, addVideoAction } from "@/app/admin/(protected)/galeria/actions";
import { replaceFileField, replaceFileFields } from "@/lib/supabase/clientUpload";
import type { MomentGroup } from "@/lib/pulse/moments";
import { assertValidVideoUpload } from "@/lib/uploadValidation";

const inputClass =
  "h-11 w-full rounded-brand border border-line bg-paper px-4 text-sm text-ink outline-none transition-colors focus-visible:border-brand-red";
const labelClass = "mb-1.5 block text-xs font-medium text-slate";

function SubmitButton({ label, pendingLabel, icon: Icon }: { label: string; pendingLabel: string; icon: typeof ImagePlus }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full justify-center sm:w-auto">
      <Icon size={16} />
      {pending ? pendingLabel : label}
    </Button>
  );
}

type UploadEvent = { id: string; title: string; moments: MomentGroup[] };

const OTHER = "__other";

/** "Momento" for the photos/video: every session of the chosen event's Pulse
 * programme, grouped by day, plus "Outro…" for a free-text one — or just
 * free text when the event has no programme. Submits as `dayOrSession`. */
function MomentField({ id, moments }: { id: string; moments: MomentGroup[] }) {
  const [choice, setChoice] = useState("");
  if (moments.length === 0) {
    return (
      <div>
        <label className={labelClass} htmlFor={id}>
          Momento (opcional)
        </label>
        <input id={id} name="dayOrSession" placeholder="ex.: Painel, Stands, Foto geral…" className={inputClass} />
      </div>
    );
  }
  return (
    <div>
      <label className={labelClass} htmlFor={id}>
        Momento do evento
      </label>
      <select
        id={id}
        name={choice === OTHER ? undefined : "dayOrSession"}
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        className={inputClass}
      >
        <option value="">Sem momento</option>
        {moments.map((g, i) => (
          <optgroup key={i} label={g.label}>
            {g.moments.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </optgroup>
        ))}
        <option value={OTHER}>Outro…</option>
      </select>
      {choice === OTHER && (
        <input
          name="dayOrSession"
          required
          autoFocus
          placeholder="Nome do momento"
          className={`mt-2 ${inputClass}`}
        />
      )}
    </div>
  );
}

/** `eventId` = the event open on the page, already chosen in the form. */
/** `eventId` = the event open on the page, already chosen in the form.
 * `album` = the photo-site album linked to it, when photos can go there. */
export function UploadForms({
  events,
  eventId = "",
  album,
}: {
  events: UploadEvent[];
  eventId?: string;
  album?: { name: string; canUpload: boolean };
}) {
  const [destination, setDestination] = useState(album?.canUpload ? "album" : "site");
  const [imgEvent, setImgEvent] = useState(eventId);
  const [vidEvent, setVidEvent] = useState(eventId);
  const momentsOf = (id: string) => events.find((e) => e.id === id)?.moments ?? [];
  const [tab, setTab] = useState<"images" | "video">("images");
  const imageFormRef = useRef<HTMLFormElement>(null);
  const videoFormRef = useRef<HTMLFormElement>(null);
  // Bumped after a successful upload to remount ImagePicker (and so clear
  // its previews) — form.reset() alone wouldn't fire its onChange.
  const [imagePickerKey, setImagePickerKey] = useState(0);

  return (
    <div className="rounded-brand border border-line bg-paper p-5">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("images")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "images" ? "bg-brand-red/10 text-brand-red" : "text-slate"}`}
        >
          Imagens
        </button>
        <button
          type="button"
          onClick={() => setTab("video")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "video" ? "bg-brand-red/10 text-brand-red" : "text-slate"}`}
        >
          Vídeo
        </button>
      </div>

      {tab === "images" ? (
        <form
          ref={imageFormRef}
          action={async (formData) => {
            try {
              // original names, for the photo site (it keeps them to skip repeats)
              for (const f of formData.getAll("files")) if (f instanceof File && f.size > 0) formData.append("fileNames", f.name);
              await replaceFileFields(formData, "files");
              const { uploaded, failed, skipped, error } = await uploadImagesAction(formData);
              if (error) {
                toast.error(error, { duration: 10000 });
                return;
              }
              imageFormRef.current?.reset();
              setImagePickerKey((k) => k + 1);
              if (uploaded > 0) toast.success(uploaded === 1 ? "1 imagem carregada." : `${uploaded} imagens carregadas.`);
              if (skipped > 0) toast.info(skipped === 1 ? "1 imagem já estava no álbum." : `${skipped} imagens já estavam no álbum.`);
              if (failed > 0)
                toast.error(
                  `${failed === 1 ? "1 imagem falhou" : `${failed} imagens falharam`}. Confirma que são JPG, PNG, WEBP, GIF ou AVIF e tenta de novo.`,
                  { duration: 10000 },
                );
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Não foi possível carregar as imagens.");
            }
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="img-event">
                Evento
              </label>
              <select
                id="img-event"
                name="eventId"
                required
                value={imgEvent}
                onChange={(e) => setImgEvent(e.target.value)}
                className={inputClass}
              >
                <option value="" disabled>
                  Escolhe o evento…
                </option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <MomentField key={imgEvent} id="img-day" moments={momentsOf(imgEvent)} />
          </div>
          {album && (
            <fieldset>
              <legend className={labelClass}>Guardar as fotos em</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { value: "album", title: `Site de fotos — ${album.name}`, hint: "fotos.mediacraft.co.mz", off: !album.canUpload },
                  { value: "site", title: "Este site", hint: "Supabase do site", off: false },
                ].map((o) => (
                  <label
                    key={o.value}
                    className={`flex cursor-pointer items-start gap-2 rounded-brand border p-3 text-sm ${destination === o.value ? "border-brand-red bg-brand-red/5" : "border-line"} ${o.off ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <input
                      type="radio"
                      name="destination"
                      value={o.value}
                      checked={destination === o.value}
                      disabled={o.off}
                      onChange={() => setDestination(o.value)}
                      className="mt-0.5 accent-brand-red"
                    />
                    <span>
                      <span className="block font-medium text-ink">{o.title}</span>
                      <span className="block text-xs text-slate">{o.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              {!album.canUpload && (
                <p className="mt-1 text-xs text-slate">
                  Para enviar para o site de fotos, falta pôr a chave secreta dele no servidor (EXTERNAL_GALLERY_SECRET_KEY).
                </p>
              )}
            </fieldset>
          )}
          <div>
            <label className={labelClass} htmlFor="img-caption">
              Legenda (aplicada a todas as imagens deste envio)
            </label>
            <input id="img-caption" name="caption" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="img-files">
              Imagens (podes escolher várias)
            </label>
            <ImagePicker key={imagePickerKey} inputId="img-files" />
          </div>
          <SubmitButton label="Carregar imagens" pendingLabel="A carregar…" icon={ImagePlus} />
        </form>
      ) : (
        <form
          ref={videoFormRef}
          action={async (formData) => {
            try {
              const file = formData.get("file");
              if (file instanceof File && file.size > 0) assertValidVideoUpload(file);
              await replaceFileField(formData, "file");
              await addVideoAction(formData);
              videoFormRef.current?.reset();
              toast.success("Vídeo adicionado com sucesso!");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Não foi possível adicionar o vídeo.");
            }
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="vid-event">
                Evento
              </label>
              <select
                id="vid-event"
                name="eventId"
                required
                value={vidEvent}
                onChange={(e) => setVidEvent(e.target.value)}
                className={inputClass}
              >
                <option value="" disabled>
                  Escolhe o evento…
                </option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <MomentField key={vidEvent} id="vid-day" moments={momentsOf(vidEvent)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="vid-caption">
              Título/legenda
            </label>
            <input id="vid-caption" name="caption" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="vid-link">
              Link do vídeo (YouTube/Vimeo)
            </label>
            <input id="vid-link" name="externalVideoUrl" placeholder="https://…" className={inputClass} />
          </div>
          <p className="text-center text-xs text-slate">— ou —</p>
          <div>
            <label className={labelClass} htmlFor="vid-file">
              Carregar ficheiro de vídeo
            </label>
            <input id="vid-file" name="file" type="file" accept="video/*" className={inputClass} />
          </div>
          <SubmitButton label="Adicionar vídeo" pendingLabel="A adicionar…" icon={Video} />
        </form>
      )}
    </div>
  );
}
