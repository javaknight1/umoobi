import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { NoticeForm } from "./notice-form";

export const metadata: Metadata = { title: "Copyright and takedowns" };

export default function DmcaPage() {
  return (
    <LegalPage title="Copyright and takedowns" updated="December 23, 2026">
      <p>
        If you believe something on Umoobi infringes your copyright, send a notice below. We remove material when we
        receive a valid notice, tell the filmmaker, and restore it 10 to 14 business days after a valid counter-notice
        unless you tell us you&apos;ve filed a court action.
      </p>
      <p className="text-sm text-muted">Designated agent registration with the U.S. Copyright Office is pending.</p>
      <NoticeForm />
      <h2>If your film was removed by mistake</h2>
      <p>
        If you believe your material was removed by mistake or misidentification, or that you have the right to use it,
        email a counter-notice to <a href="mailto:copyright@umoobi.com">copyright@umoobi.com</a> with:
      </p>
      <ul>
        <li>Your name, address, phone number and email.</li>
        <li>What was removed, and the link where it appeared.</li>
        <li>A statement, under penalty of perjury, that you have a good-faith belief the material was removed because of a mistake or misidentification.</li>
        <li>A statement that you consent to the jurisdiction of the federal district court for your address (or, if you live outside the United States, the federal court in Baltimore, Maryland), and that you&apos;ll accept service of process from the person who sent the notice or their agent.</li>
        <li>Your physical or electronic signature.</li>
      </ul>
      <p>We may send a copy of your counter-notice to the person who sent the original notice.</p>
      <h2>Repeat infringers</h2>
      <p>
        We close accounts that have received three separate DMCA notices, and may close an account sooner when
        that&apos;s appropriate. A notice doesn&apos;t count if the material was restored after a counter-notice. See the{" "}
        <Link href="/legal/content-guidelines">content guidelines</Link> for our other rules.
      </p>
    </LegalPage>
  );
}
