"use client";

import Link from "next/link";
import { SA_LANG } from "@/lib/copy";
import { useLocale, useT } from "./LangProvider";

export default function NotFoundView() {
  const t = useT().notFound;
  const { locale } = useLocale();
  return (
    <main id="main" className="page nf">
      <p className="nf-word" lang={SA_LANG[locale]} aria-hidden>{t.word}</p>
      <h1>{t.title}</h1>
      <p className="lead">{t.body}</p>
      <Link className="btn" href="/">{t.back}</Link>
    </main>
  );
}
