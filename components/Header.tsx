"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SA_LANG } from "@/lib/copy";
import { PAGES, fill } from "@/lib/pages";
import { LangSwitch, useLocale, useT } from "./LangProvider";

export const LEGAL = ["/legal", "/privacy", "/terms", "/licences"];

export default function Header() {
  const t = useT();
  const { locale } = useLocale();
  const n = PAGES[locale].nav;
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const links: [string, string, boolean][] = [
    ["/texts", n.texts, path === "/texts"],
    ["/story", n.story, path === "/story"],
    ["/legal", n.legal, LEGAL.includes(path)],
  ];
  useEffect(() => menu.current?.close(), [path]);
  const shut = () => menu.current?.close();
  return (
    <header className="top" id="top">
      <Link href="/" className="mark" aria-label={t.nav.home}>
        <span lang={SA_LANG[locale]}>{t.word}</span>
        {locale === "en" && <small>{t.brand}</small>}
      </Link>
      <nav className="nav" aria-label={n.pages}>
        {links.map(([href, name, on]) => <Link key={href} href={href} aria-current={on ? "page" : undefined}>{name}</Link>)}
      </nav>
      <div className="side">
        <LangSwitch />
        <a className="btn small" href="/#launch">{t.nav.notify}</a>
      <button type="button" className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}><i aria-hidden /><span>{n.menu}</span></button>
      </div>
      <dialog ref={menu} className="menu" aria-label={n.menu} onClick={(e) => e.target === menu.current && shut()}>
        <div>
          <button type="button" className="menu-x" onClick={shut}>{n.close}</button>
          <nav aria-label={n.pages}>
            {links.map(([href, name, on], i) => (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} onClick={shut}>
                <b>{name}</b><span>{fillDoor(locale, i)}</span>
              </Link>
            ))}
          </nav>
          <a className="btn" href="/#launch" onClick={shut}>{t.nav.notify}</a>
        </div>
      </dialog>
    </header>
  );
}

function fillDoor(l: "en" | "hi" | "ta", i: number) {
  const d = PAGES[l].doors;
  return fill([d.texts, d.story, d.legal][i]);
}
