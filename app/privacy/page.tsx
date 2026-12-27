import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Akshara collects, what it does not, and the two things stored in your browser.",
};

export default function Privacy() {
  return (
    <>
      <main className="doc-page" id="main">
        <div className="container">
          <header className="page-head">
            <span className="eyebrow">The short version</span>
            <h1>Privacy</h1>
            <p className="lead">
              We do not want your data. There are no accounts, no sign-in, no
              tracking pixels and no advertising on this site. Two small
              preferences are stored in your own browser and never leave your
              device. The Akshara app has{" "}
              <a className="inline" href="#app">its own section below</a>.
            </p>
          </header>

          <section className="prose">
            <h2>What stays on your device</h2>
            <p>
              When you change the text size or switch between the light and dark
              theme, that choice is saved in your browser&apos;s local storage
              under <code>ak-theme</code> and <code>ak-step</code>. It is not a
              cookie, it is never transmitted to us, and clearing your browser
              data removes it. That is the entire list.
            </p>

            <h2>If you join the waitlist</h2>
            <p>
              The waitlist form asks for one thing: an email address. It is stored
              for one purpose — to tell you when Akshara opens — and it is used
              once, for that. We do not sell it, share it, or add you to anything
              else. Every message carries an unsubscribe link, and you can ask us
              to delete your address at any time and we will.
            </p>

            <h2>What we do not do</h2>
            <ul>
              <li>No accounts, logins or profiles.</li>
              <li>No analytics or behavioural tracking of any kind.</li>
              <li>No advertising, and no advertising networks.</li>
              <li>No selling, renting or sharing of personal information — there is none to sell.</li>
              <li>No newsletter beyond the single launch email you asked for.</li>
            </ul>

            <h2>What other companies see</h2>
            <p>
              Being honest here matters more than looking clean, so: two third
              parties do receive something when you load a page.
            </p>
            <ul>
              <li>
                <strong>Our host.</strong> This site is served by Vercel, which
                keeps ordinary server logs — IP address, page requested, time,
                browser type — for operational and security purposes. We do not
                query these logs to build any picture of you.
              </li>
              <li>
                <strong>Google Fonts.</strong> The typefaces are loaded from
                Google&apos;s font servers, which means Google receives your IP
                address and browser details when a page loads. We would prefer it
                otherwise and intend to self-host the fonts; until we do, this
                notice is the accurate description.
              </li>
            </ul>

            <h2>Children</h2>
            <p>
              This site is suitable for readers of any age and collects nothing
              from anyone, including children.
            </p>

            <h2>Changes</h2>
            <p>
              If this policy changes, the change will be described here in plain
              language rather than quietly rewritten. If we ever add anything that
              collects data — a newsletter, a saved reading position, a comment —
              it will be opt-in and it will be named here first.
            </p>

            <h2 id="app">The Akshara app</h2>
            <p>
              The app has no accounts, no ads and no tracking. It does not send
              anything about you to us or to anyone else.
            </p>
            <ul>
              <li>
                <strong>What stays on your phone.</strong> The verses you have
                read and the days you read them, your place in each text, and
                your settings: language, theme, text size and daily verse. If
                you use the birth star page, your birth details are used once,
                on the phone, to work out your star, and are then forgotten. The
                app keeps only the star and the deity you choose.
              </li>
              <li>
                <strong>Backups.</strong> If your phone backs up to iCloud or a
                computer, that backup can include what the app keeps, the same
                as for any app. We cannot see it.
              </li>
              <li>
                <strong>Deleting it.</strong> Deleting the app deletes everything
                it keeps on your phone.
              </li>
              <li>
                <strong>The texts.</strong> They come with the app, so reading
                does not use the internet. Links to this website open in your
                browser, where the rest of this page applies.
              </li>
              <li>
                <strong>What Apple tells us.</strong> If you have chosen to share
                analytics with app developers in your iPhone&apos;s settings,
                Apple gives us totals such as crashes and downloads. They do not
                identify you.
              </li>
              <li>
                <strong>Children.</strong> The app collects nothing from anyone,
                including children.
              </li>
              <li>
                <strong>Changes.</strong> If a later version adds something that
                uses your data, such as accounts, this page will say so before
                that version is released.
              </li>
            </ul>

            <h2>Questions</h2>
            <p>
              Write to <a className="inline" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
            </p>

            <p className="updated">Last updated {new Date().getFullYear()}.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
