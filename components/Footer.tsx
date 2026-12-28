"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SITE } from "@/lib/site";
import { PAGES, fill } from "@/lib/pages";
import Alpana from "./Alpana";
import { useLocale, useT } from "./LangProvider";

const STEPS = ["0.92", "1", "1.14", "1.3"];

export default function Footer() {
  const t = useT();
  const { locale } = useLocale();
  const p = PAGES[locale];
  const eng = p.legal.english;
  const [step, setStep] = useState("1");
  useEffect(() => {
    try {
      setStep(localStorage.getItem("ak-step") || "1");
    } catch {}
  }, []);
  const apply = useCallback((s: string) => {
    setStep(s);
    document.documentElement.style.setProperty("--step", s);
    try {
      localStorage.setItem("ak-step", s);
    } catch {}
  }, []);

  return (
    <footer className="foot">
      <Alpana className="foot-art" />
      <nav className="foot-doors" aria-label={p.nav.pages}>
        <Link href="/texts"><b>{p.nav.texts}</b><span>{fill(p.doors.texts)}</span></Link>
        <Link href="/story"><b>{p.nav.story}</b><span>{p.doors.story}</span></Link>
        <Link href="/legal"><b>{p.nav.legal}</b><span>{p.doors.legal}</span></Link>
      </nav>
      <div className="foot-row">
        <nav aria-label={p.nav.legal}>
          <Link href="/privacy">{p.legal.tabs.privacy} {eng}</Link>
          <Link href="/terms">{p.legal.tabs.terms} {eng}</Link>
          <Link href="/licences">{p.legal.tabs.licences} {eng}</Link>
          <a href={`mailto:${SITE.contactEmail}`}>{t.footer.contact}</a>
        </nav>
        <div className="sizes" role="group" aria-label={t.size.label}>
          <span aria-hidden>{t.size.label}</span>
          {STEPS.map((s, i) => (
            <button key={s} type="button" aria-label={t.size.names[i]} title={t.size.names[i]} aria-pressed={step === s} onClick={() => apply(s)} style={{ fontSize: `${0.8 + i * 0.16}rem` }}>A</button>
          ))}
        </div>
      </div>
      <p className="foot-note">{t.footer.note} <span>© {SITE.copyrightYear} {t.footer.rights}</span></p>
    </footer>
  );
}
