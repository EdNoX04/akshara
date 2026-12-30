import { metaLegal } from "@/lib/meta";
import { SITE } from "@/lib/site";
import L from "@/components/L";
import LegalShell from "@/components/legal/LegalShell";

const ABOUT = "How this site and what is on it may be used, who owns what, and what happens when we are wrong.";
export const metadata = metaLegal("en", "/terms", ABOUT);

export default function Terms() {
  return (
    <LegalShell which="terms" updated={SITE.lastUpdated}>
            <h1>Terms</h1>
            <p className="lead">
              Read anything here. Quote it with attribution. Tell us when we are
              wrong. That is most of it — the rest is below.
            </p>
            <h2>Who owns what</h2>
            <p>
              The source texts — the Vedas, the Upanishads, the epics, the Puranas
              and the rest — are ancient and belong to everyone. Nobody can own
              them and we do not claim to.
            </p>
            <p>
              What is ours is the work built on top: the explanatory writing, the
              arrangement, the translations we have made ourselves, the design and
              the code. That material is &copy; {SITE.copyrightYear}{" "}
              {SITE.name}. You may quote it freely for study, teaching, review or
              discussion with attribution and a link. You may not republish it
              wholesale or use it to train a commercial model without asking.
            </p>

            <h2>What this site is not</h2>
            <p>
              It is not a religious authority and it does not speak for any
              tradition, sampradaya, lineage or institution. It is not a
              substitute for a teacher. Nothing here is legal, medical or
              financial advice.
            </p>

            <h2>Accuracy, and what happens when we are wrong</h2>
            <p>
              Every verse carries its number and every text says where it comes
              from, so that you can check us. The{" "}
              <L href="/texts">page about the texts</L> shows how far each one has
              been compared with a printed book. The translations and notes were written with
              the help of AI, and no scholar has reviewed them yet. We will get
              things wrong. When you show us, we correct it. To report an error,
              write to{" "}
              <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
            </p>
            <p>
              Where scholars genuinely disagree, we say so and name the positions
              rather than pick a winner. Where a claim is popular but false, we
              say that plainly. Neither of those is an attack on anyone&apos;s faith.
            </p>

            <h2>If something here is yours</h2>
            <p>
              Sanskrit passages are quoted with text, chapter and verse. Where we
              use an existing published translation rather than our own, it is
              attributed at the point of use. If you believe something here
              infringes a right you hold, write to us and we will act quickly.
            </p>

            <h2>Other people&apos;s work</h2>
            <p>
              Texts, typefaces, software and pictures that came from others are
              listed with their licences on the{" "}
              <L href="/licences">licences page</L>. Those licences stand, and
              nothing on this page takes away what they give you.
            </p>

            <h2>No warranty</h2>
            <p>
              The site is provided as it is. We do our best, and we do not
              guarantee that it will be free of errors or always available.
            </p>

            <h2>Contact</h2>
            <p>
              <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
            </p>
    </LegalShell>
  );
}
