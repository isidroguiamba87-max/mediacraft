import { createClient } from "./server";
import { createServiceClient } from "./service";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export const CONTACT_PAGE_SIZE = 30;

/** Public write — only from POST /api/contact, after validation there. */
export async function addContactMessage(
  input: Pick<ContactMessage, "name" | "email" | "phone" | "subject" | "message">,
): Promise<void> {
  const { error } = await createServiceClient().from("contact_messages").insert(input);
  if (error) throw error;
}

/** Admin-only via RLS, newest first. `null` when the table can't be read
 * (migration 2026-12-02_contact_messages.sql not run yet). */
export async function listContactMessages(
  unreadOnly: boolean,
  page: number,
): Promise<{ messages: ContactMessage[]; total: number } | null> {
  const supabase = await createClient();
  const start = (page - 1) * CONTACT_PAGE_SIZE;
  let query = supabase
    .from("contact_messages")
    .select("id, name, email, phone, subject, message, read_at, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(start, start + CONTACT_PAGE_SIZE - 1);
  if (unreadOnly) query = query.is("read_at", null);

  const { data, error, count } = await query;
  if (error) {
    // PGRST103: page past the end (e.g. its last message was just deleted)
    if (error.code === "PGRST103") return { messages: [], total: 0 };
    console.error("[contact] list failed:", error.code);
    return null;
  }
  return {
    total: count ?? 0,
    messages: data.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      subject: r.subject,
      message: r.message,
      readAt: r.read_at,
      createdAt: r.created_at,
    })),
  };
}

/** Never throws: feeds the menu badge on every admin page. */
export async function countUnreadContactMessages(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return error ? 0 : (count ?? 0);
}

export async function setContactMessageRead(id: string, read: boolean): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("contact_messages")
    .update({ read_at: read ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteContactMessage(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").delete().eq("id", id);
  if (error) throw error;
}
