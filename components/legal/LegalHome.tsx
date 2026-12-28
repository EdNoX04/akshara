"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import { useLocale } from "@/components/LangProvider";
import { PAGES } from "@/lib/pages";
import { SITE } from "@/lib/site";
import { LegalTabs } from "./LegalShell";

export default function LegalHome() {
  const { locale } = useLocale();
  const t = PAGES[locale].legal;
  return (
    <>
      <main className="inner legal" id="main">
        <LegalTabs />
        <h1>{t.h1}</h1>
        <p className="lead">{t.lead}</p>
        <div className="briefs">
          {(["privacy", "terms", "licences"] as const).map((k) => (
            <section key={k}>
              <h2><Link href={`/${k}`}>{t.tabs[k]}</Link></h2>
              <ul>{t[k].map((s) => <li key={s}>{s}</li>)}</ul>
              <Link className="more" href={`/${k}`} aria-label={`${t.read}: ${t.tabs[k]}`}>{t.read} {t.english}</Link>
            </section>
          ))}
        </div>
        <section className="wrong">
          <h2>{t.wrong.h2}</h2>
          <p>{t.wrong.body}</p>
          <a className="btn" href={`mailto:${SITE.contactEmail}`}>{t.wrong.cta}</a>
        </section>
      </main>
      <Footer />
    </>
  );
}
