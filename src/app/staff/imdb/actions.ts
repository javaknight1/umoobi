"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email";
import { layout } from "@/lib/email/templates";
import { createAdminClient } from "@/lib/supabase/admin";

/** Verifies or removes an IMDb link. Matching on the id too means a link changed since the page loaded is left alone. */
export async function decideImdb(form: FormData) {
  const staff = await requireStaff("/staff/imdb");
  const userId = String(form.get("user_id"));
  const imdbId = String(form.get("imdb_id"));
  const verify = form.get("decision") === "verify";
  const db = createAdminClient();
  const links = db.from("imdb_links");
  const { data, error } = await (verify
    ? links.update({ status: "verified", verified_at: new Date().toISOString() })
    : links.delete()
  )
    .eq("user_id", userId)
    .eq("imdb_id", imdbId)
    .select("user_id");
  if (error) throw new Error("Couldn't save the IMDb decision");
  if (data.length) {
    await db.from("staff_audit_log").insert({ actor_id: staff.id, action: verify ? "imdb.verify" : "imdb.remove", target: `user:${userId}`, detail: { imdb_id: imdbId } });
    if (!verify) {
      const { data: owner } = await db.auth.admin.getUserById(userId);
      if (owner.user?.email) {
        const subject = "We removed the IMDb link from your Umoobi page";
        const text = "We couldn't confirm that the IMDb page you connected is yours, so we removed the link. If it is yours, reply to this email and we'll look again.";
        await sendEmail({ to: owner.user.email, subject, text, html: layout(subject, `<p>${text}</p>`) });
      }
    }
  }
  revalidatePath("/staff/imdb");
}
