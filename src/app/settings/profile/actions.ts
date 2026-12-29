"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { IMDB_INVALID, IMDB_TAKEN, parseImdbId } from "@/lib/imdb";
import { createClient } from "@/lib/supabase/server";

/** Saves the claimed person page (RLS: only the claimant can edit name, bio and photo). */
export async function saveProfile(form: FormData) {
  const user = await requireUser("/settings/profile");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const bio = String(form.get("bio") ?? "").trim().slice(0, 1500) || null;
  let photo = String(form.get("photo_url") ?? "").trim() || null;
  if (photo && !/^https:\/\//i.test(photo)) photo = null; // https images only
  if (!name) redirect("/settings/profile?claim_error=Add+your+name");

  const supabase = await createClient();
  await supabase.from("people").update({ name, bio, photo_url: photo }).eq("claimed_by", user.id);
  redirect("/settings/profile?saved=1");
}

/** Connects, changes or (when blank) removes the user's IMDb page (D70). */
export async function saveImdb(form: FormData) {
  await requireUser("/settings/profile");
  const input = String(form.get("imdb") ?? "").trim();
  const id = input ? parseImdbId(input) : null;
  const fail = (message: string): never => redirect(`/settings/profile?imdb_error=${encodeURIComponent(message)}`);
  if (input && !id) fail(IMDB_INVALID);

  const supabase = await createClient();
  // The generated type says string, but null removes the link.
  const { error } = await supabase.rpc("set_imdb_link", { p_imdb_id: id as string });
  if (error) fail(error.code === "23505" ? IMDB_TAKEN : "Couldn't save your IMDb page. Try again.");
  redirect("/settings/profile?saved=1");
}
