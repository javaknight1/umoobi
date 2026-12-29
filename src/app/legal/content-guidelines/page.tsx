import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Content guidelines" };

/** From Rob's Terms of Service Draft 3, fitted to D4 (any film type, nothing sexually explicit) and D42. */
export default function ContentGuidelinesPage() {
  return (
    <LegalPage title="Content guidelines" updated="December 23, 2026">
      <p>
        These rules cover everything you put on Umoobi: films, trailers, posters, profiles and reviews. We remove
        anything that breaks them.
      </p>
      <h2>What isn&apos;t allowed</h2>
      <ul>
        <li>Anything that infringes someone else&apos;s copyright, trademark, privacy or other rights.</li>
        <li>Pornography or other sexually explicit content.</li>
        <li>Anything that exploits or endangers minors.</li>
        <li>Content that defames someone, or promotes hatred of or discrimination against a person or group.</li>
        <li>Stalking, threats, harassment, intimidation or encouraging others to commit violence.</li>
        <li>Real unlawful acts, extreme violence or animal cruelty, shown to promote or glorify them.</li>
        <li>A real person&apos;s private details, such as Social Security or bank numbers, home address or phone number.</li>
        <li>AI-generated imagery that isn&apos;t declared. See the <Link href="/legal/ai-policy">AI policy</Link>.</li>
        <li>Anything else that breaks the law.</li>
      </ul>
      <p>
        Films can tell stories about crime, violence and other hard subjects. These rules are about what a film does to
        real people and animals, not about which stories it can tell.
      </p>
      <h2>If you break these rules</h2>
      <p>
        We close accounts after three separate violations. For serious violations we may close an account sooner.
      </p>
    </LegalPage>
  );
}
