import { imdbUrl, type ImdbLink as Link } from "@/lib/imdb";

/** Button to someone's IMDb page. Self-reported until staff verify it. */
export function ImdbLink({ link }: { link: Link }) {
  return (
    <a href={imdbUrl(link.imdb_id)} target="_blank" rel={link.verified ? "noopener" : "nofollow noopener"} className="btn-ghost">
      IMDb
      <span className={`ml-2 text-sm ${link.verified ? "text-ok" : "text-muted"}`}>{link.verified ? "✓ Verified" : "Not verified"}</span>
    </a>
  );
}
