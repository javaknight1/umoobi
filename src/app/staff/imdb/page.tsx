import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { Avatar } from "@/components/brand";
import { requireStaff } from "@/lib/auth/session";
import { imdbUrl } from "@/lib/imdb";
import { createClient } from "@/lib/supabase/server";
import { decideImdb } from "./actions";

export const metadata: Metadata = { title: "IMDb links · Staff", robots: { index: false } };

export default function StaffImdbPage() {
  return (
    <div className="w-full">
      <PageHeader eyebrow="Umoobi staff" title="IMDb links" />
      <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
        <Links />
      </Suspense>
    </div>
  );
}

async function Links() {
  await requireStaff("/staff/imdb");
  const supabase = await createClient();
  // "pending" sorts before "verified".
  const { data } = await supabase.from("imdb_links").select("*").order("status").order("created_at").limit(100);
  const links = data ?? [];
  const ids = links.map((l) => l.user_id);
  const [{ data: people }, { data: accounts }] = await Promise.all([
    supabase.from("people").select("name, slug, photo_url, claimed_by, credits(role, film:films(title))").in("claimed_by", ids),
    supabase.from("filmmaker_accounts").select("display_name, slug, legal_name, identity_status, status, owner_id").in("owner_id", ids),
  ]);

  return (
    <section className="card mt-6">
      <p className="text-muted">
        Open the IMDb page and compare the name, photo and credits. Verify only if it&apos;s clearly the same person.
        Removing a link emails them.
      </p>
      {links.length ? (
        <ul className="mt-4 grid">
          {links.map((l) => {
            const person = people?.find((p) => p.claimed_by === l.user_id);
            const account = accounts?.find((a) => a.owner_id === l.user_id);
            const name = person?.name ?? account?.display_name ?? "Unknown";
            return (
              <li key={l.user_id} className="flex flex-wrap items-start gap-5 border-b border-line py-5 last:border-0" data-testid="imdb-item">
                {person?.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={person.photo_url} alt={name} className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <Avatar name={name} size={56} />
                )}
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="font-display text-lg">
                    {name}
                    {l.status === "verified" ? <span className="ml-2 text-sm text-ok">✓ Verified</span> : null}
                  </p>
                  <a href={imdbUrl(l.imdb_id)} target="_blank" rel="noopener" className="w-fit underline">
                    Open IMDb page ({l.imdb_id})
                  </a>
                  {person ? (
                    <p className="text-sm text-muted">
                      <Link href={`/p/${person.slug}`} className="underline">
                        Cast and crew page
                      </Link>
                      {" · "}
                      {person.credits.map((c) => `${c.role}, ${c.film?.title ?? "untitled"}`).join("; ") || "No credits"}
                    </p>
                  ) : null}
                  {account ? (
                    <p className="text-sm text-muted">
                      Filmmaker:{" "}
                      {account.status === "approved" ? (
                        <Link href={`/c/${account.slug}`} className="underline">
                          {account.display_name}
                        </Link>
                      ) : (
                        `${account.display_name} (${account.status})`
                      )}
                      {` · Legal name: ${account.legal_name ?? "none"} · ID check: ${account.identity_status}`}
                    </p>
                  ) : null}
                </div>
                <form action={decideImdb} className="flex flex-wrap gap-2">
                  <input type="hidden" name="user_id" value={l.user_id} />
                  <input type="hidden" name="imdb_id" value={l.imdb_id} />
                  {l.status === "pending" ? (
                    <button name="decision" value="verify" className="btn bg-ok text-white">
                      Verify
                    </button>
                  ) : null}
                  <button name="decision" value="remove" className="btn border border-bad text-bad">
                    Remove
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-muted">Nobody has connected IMDb yet.</p>
      )}
    </section>
  );
}
