"use client";

import L from "@/components/L";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SA_LANG } from "@/lib/copy";
import { PAGES, fill } from "@/lib/pages";
import { bare } from "@/lib/paths";
import { LangSwitch, useLocale, useT } from "./LangProvider";

export const LEGAL = ["/legal", "/privacy", "/terms", "/licences"];

export default function Header() {
  const t = useT();
  const { locale } = useLocale();
  const n = PAGES[locale].nav;
  const path = bare(usePathname());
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
      <L href="/" className="mark" aria-label={t.nav.home}>
        <span lang={SA_LANG[locale]}>{t.word}</span>
        {locale === "en" && <small>{t.brand}</small>}
      </L>
      <nav className="nav" aria-label={n.pages}>
        {links.map(([href, name, on]) => <L key={href} href={href} aria-current={on ? "page" : undefined}>{name}</L>)}
      </nav>
      <div className="side">
        <LangSwitch />
        <L className="btn small" href="/#launch">{t.nav.notify}</L>
      <button type="button" className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}><i aria-hidden /><span>{n.menu}</span></button>
      </div>
      <dialog ref={menu} className="menu" aria-label={n.menu} onClick={(e) => e.target === menu.current && shut()}>
        <div>
          <button type="button" className="menu-x" onClick={shut}>{n.close}</button>
          <nav aria-label={n.pages}>
            {links.map(([href, name, on], i) => (
              <L key={href} href={href} aria-current={on ? "page" : undefined} onClick={shut}>
                <b>{name}</b><span>{fillDoor(locale, i)}</span>
              </L>
            ))}
          </nav>
          <L className="btn" href="/#launch" onClick={shut}>{t.nav.notify}</L>
        </div>
      </dialog>
    </header>
  );
}

function fillDoor(l: "en" | "hi" | "ta", i: number) {
  const d = PAGES[l].doors;
  return fill([d.texts, d.story, d.legal][i]);
}
