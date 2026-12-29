import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Terms" };

/**
 * Merges Rob's Terms of Service Draft 3 (2015) into the current product rules. Where they differ the Decisions log
 * wins: fees D2/D34, prices D6/D22, rentals D51, pulled films D25/D27, payouts D40, shutdown D41.
 */
export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 28, 2026">
      <p>
        These terms cover your use of Umoobi, a marketplace where independent filmmakers rent and sell their films to
        viewers in the United States. By using Umoobi or creating an account you agree to them. If you don&apos;t agree,
        don&apos;t use Umoobi.
      </p>
      <h2>Changes to these terms</h2>
      <p>
        We may change these terms and the policies they link to. Changes apply to new members when we post them, and to
        existing members 30 days after posting unless we say otherwise.
      </p>
      <h2>Accounts</h2>
      <ul>
        <li>You must be 13 or older. If you&apos;re under 18, you may use Umoobi only with the involvement of a parent or legal guardian.</li>
        <li>Umoobi is available in the United States only. Don&apos;t misrepresent where you are or work around location limits.</li>
        <li>Give accurate information and keep it up to date. If you sign up for a business or organization, you must have the authority to bind it to these terms.</li>
        <li>Accounts are for one person. Keep your sign-in links and email account secure. You&apos;re responsible for activity on your account; tell us right away if someone else has used it. We aren&apos;t liable for losses from unauthorized use.</li>
      </ul>
      <h2>Viewers</h2>
      <ul>
        <li>Rentals and purchases are licenses to watch, not ownership. See <Link href="/legal/license">what you get when you rent or buy</Link>.</li>
        <li>Watching is for personal, non-commercial use. Don&apos;t copy, sell, rent, sublicense or publicly show a film, even for free, unless the law allows it.</li>
        <li>Prices are set by filmmakers and can change at any time. We don&apos;t refund the difference if a price drops later. Sales tax is added at checkout and paid by Umoobi to each state.</li>
        <li>Sales are final. We don&apos;t offer refunds for a change of mind, even if you haven&apos;t started watching. We refund only where these terms or our linked policies say so, or where the law requires it.</li>
        <li>Some films contain nudity, profanity, violence or other mature material. If you&apos;re under 18, don&apos;t watch them.</li>
        <li>Reviews are open only to people who bought or rented the film. Don&apos;t post anything unlawful or misleading.</li>
        <li>If you break these terms, we may end your access to films or close your account without a refund.</li>
      </ul>
      <h2>Filmmakers</h2>
      <ul>
        <li>You must be verified before uploading.</li>
        <li>You keep ownership of your films. You and Umoobi are independent contractors, not partners.</li>
        <li>You give Umoobi a non-exclusive license to host, copy, transcode, stream, display and promote what you upload, and to license it to viewers for personal viewing, following the choices you make. It lasts while your film is offered on Umoobi, and after that for as long as needed to honor active rentals.</li>
        <li>You choose whether to rent, sell or both, and set your prices and rental window.</li>
        <li>Umoobi takes 10% of each sale, with a minimum of $0.25, and the card processing fee is deducted from your share. Each is shown on its own line. Earnings are paid monthly in U.S. dollars.</li>
        <li>You&apos;re responsible for reporting and paying taxes on your earnings.</li>
        <li>Prices start at $0.99. Films can be free only if they run under 5 minutes. Free trailers and clips are limited to 15% of the runtime.</li>
        <li>Everything you upload must follow the <Link href="/legal/content-guidelines">content guidelines</Link>. Films that use AI-generated imagery must be declared and are labeled; undeclared AI is removed with a strike. See the <Link href="/legal/ai-policy">AI policy</Link>.</li>
        <li>You can remove a film at any time. Purchases from the last 30 days are refunded from your share.</li>
        <li>Uploads are limited each calendar year: 3 features and 12 shorts for new accounts, 12 features and unlimited shorts for established ones. Accounts created during the alpha and closed beta can upload 1 film in total.</li>
      </ul>
      <h2>Your promises about what you upload</h2>
      <p>For everything you upload, you confirm that:</p>
      <ul>
        <li>You own or control the rights to it, including music, footage and likenesses, and can grant the license above.</li>
        <li>Umoobi won&apos;t need a license from, or owe royalties to, anyone else.</li>
        <li>It doesn&apos;t infringe anyone&apos;s rights, including intellectual property and privacy rights.</li>
        <li>It follows these terms and the law.</li>
      </ul>
      <h2>Claims caused by you</h2>
      <p>
        You will indemnify, defend and hold harmless Umoobi and its affiliates, directors, officers, employees and agents
        against third-party claims that arise from your activities on Umoobi, that you broke these terms, or that
        something you uploaded breaks the law or infringes someone&apos;s rights.
      </p>
      <h2>Copyright</h2>
      <p>
        We respond to notices of claimed infringement under the DMCA and end the accounts of repeat infringers. See{" "}
        <Link href="/dmca">copyright and takedowns</Link>.
      </p>
      <h2>Privacy</h2>
      <p>
        Our <Link href="/legal/privacy">privacy policy</Link> explains what we collect and who can see it.
      </p>
      <h2>If Umoobi closes</h2>
      <p>
        We make no promise that Umoobi will keep operating. If it closes, rentals and purchases end and refunds
        aren&apos;t guaranteed. Filmmakers are paid the balance they&apos;re owed under these terms.
      </p>
      <h2>No warranty</h2>
      <p>
        Umoobi and everything on it are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties
        of any kind. We don&apos;t promise that the service will be uninterrupted or error-free. We don&apos;t control
        and aren&apos;t responsible for other websites that Umoobi links to.
      </p>
      <h2>Liability</h2>
      <p>
        To the extent the law allows, Umoobi and its officers, directors, employees and agents aren&apos;t liable for
        indirect, incidental, special, punitive or consequential damages, or for the content or conduct of other people.
        Our total liability is limited to the amount you paid us in the 12 months before a claim.
      </p>
      <h2>Governing law and disputes</h2>
      <p>
        Maryland law governs these terms, without regard to its conflict-of-law rules. Any legal action about these terms
        or Umoobi must be brought in the state or federal courts located in Baltimore County, Maryland, and you agree to
        their jurisdiction. You and Umoobi both waive the right to a jury trial.
      </p>
      <h2>Other terms</h2>
      <ul>
        <li>We may send you notices by email or by posting them on Umoobi, and you agree to receive them electronically.</li>
        <li>If a court finds part of these terms unenforceable, the rest still applies. If we don&apos;t enforce a term right away, we can still enforce it later.</li>
        <li>You can&apos;t transfer your rights under these terms without our written permission. The terms bind both sides&apos; successors and give no rights to anyone else.</li>
        <li>
          These terms, together with the <Link href="/legal/privacy">privacy policy</Link>,{" "}
          <Link href="/legal/license">license terms</Link>,{" "}
          <Link href="/legal/content-guidelines">content guidelines</Link>, <Link href="/legal/ai-policy">AI policy</Link>{" "}
          and <Link href="/dmca">copyright policy</Link>, are the entire agreement between you and Umoobi.
        </li>
      </ul>
    </LegalPage>
  );
}
