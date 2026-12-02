import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation/contact";
import { addContactMessage } from "@/lib/supabase/contactMessages";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Contact form endpoint: validates and stores the message in
// `contact_messages`, read in the admin panel under "Mensagens".
export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`contact:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limited.ok) {
    return NextResponse.json({ error: "too many requests" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    // Generic message — never echo back which field/why, that's for the
    // client's own `required`/`type="email"` hints to handle.
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }

  // Honeypot: a real visitor never sees or fills this field (see
  // ContactForm.tsx). A bot that fills every input gets a fake success so
  // it doesn't learn to skip the field next time — just never processed.
  if (parsed.data.website) {
    return NextResponse.json({ ok: true });
  }

  const { name, email, phone, subject, message } = parsed.data;

  try {
    await addContactMessage({ name, email, phone: phone || null, subject: subject || null, message });
  } catch (err) {
    // Never log the message itself (personal data) — only why it failed.
    const { code, message: reason } = (err ?? {}) as { code?: string; message?: string };
    console.error("[contact] could not store message:", code ?? reason);
    return NextResponse.json({ error: "could not store message" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
