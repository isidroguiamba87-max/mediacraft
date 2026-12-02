"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deleteContactMessage, setContactMessageRead } from "@/lib/supabase/contactMessages";
import { logAdminAction } from "@/lib/supabase/auditLog";

// "layout" so the unread badge in the menu refreshes too.
const done = () => revalidatePath("/admin", "layout");

export async function setMessageReadAction(id: string, read: boolean) {
  await setContactMessageRead(z.uuid().parse(id), z.boolean().parse(read));
  done();
}

export async function deleteMessageAction(id: string) {
  await deleteContactMessage(z.uuid().parse(id));
  await logAdminAction("contact_message.delete", `contact_message:${id}`);
  done();
}
