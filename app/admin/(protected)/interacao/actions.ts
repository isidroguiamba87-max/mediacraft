"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createRoom,
  deletePanelMessage,
  deleteRoom,
  regenerateRoomToken,
  removeParticipant,
  updateRoom,
  type RoomInput,
} from "@/lib/supabase/panelRoom";

const done = () => revalidatePath("/admin/interacao");

const iso = z
  .string()
  .trim()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "data inválida");
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v ? v : null));

const roomSchema = z
  .object({
    title: z.string().trim().min(1, "Dê um nome à conversa.").max(120),
    scope: z.enum(["all", "session"]),
    sessionLabel: optText(200),
    maxParticipants: z
      .string()
      .trim()
      .transform((v) => (v ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 1000), "Número de pessoas inválido."),
    opensAt: iso,
    closesAt: iso,
    contactPhone: optText(40),
    contactWhatsapp: optText(40),
  })
  .refine((r) => r.scope === "all" || !!r.sessionLabel, { message: "Escolha o painel." })
  .refine((r) => !r.opensAt || !r.closesAt || Date.parse(r.closesAt) > Date.parse(r.opensAt), {
    message: "A hora de fecho tem de ser depois da hora de abertura.",
  });

export type RoomFormValues = Record<keyof RoomInput, string>;

function parse(values: RoomFormValues): RoomInput {
  const r = roomSchema.safeParse(values);
  if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Dados inválidos.");
  return r.data as RoomInput;
}

/** Returns an error message instead of throwing so the form can show it. */
export async function createRoomAction(eventId: string, values: RoomFormValues): Promise<string | null> {
  try {
    await createRoom(eventId, parse(values));
  } catch (e) {
    return e instanceof Error && !("code" in e) ? e.message : "Não foi possível criar a conversa. Confirme que o SQL das salas já foi corrido no Supabase.";
  }
  done();
  return null;
}

export async function updateRoomAction(roomId: string, values: RoomFormValues): Promise<string | null> {
  try {
    await updateRoom(roomId, parse(values));
  } catch (e) {
    return e instanceof Error && !("code" in e) ? e.message : "Não foi possível guardar.";
  }
  done();
  return null;
}

export async function regenerateRoomLinkAction(roomId: string) {
  await regenerateRoomToken(roomId);
  done();
}

export async function deleteRoomAction(roomId: string) {
  await deleteRoom(roomId);
  done();
}

export async function removeParticipantAction(participantId: string) {
  await removeParticipant(participantId);
  done();
}

export async function deletePanelMessageAction(id: string) {
  await deletePanelMessage(id);
  done();
}
