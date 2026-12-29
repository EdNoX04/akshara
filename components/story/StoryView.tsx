"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Alpana from "@/components/Alpana";
import Footer from "@/components/Footer";
import { useLocale } from "@/components/LangProvider";
import Notify from "@/components/Notify";
import { SA_LANG } from "@/lib/copy";
import { GITA_7_7, KRAMA, KRAMA_IAST, PAGES, fill } from "@/lib/pages";
import { drawLeaf, halves } from "@/components/texts/leaf";
import { buildThread, reach } from "./thread";

export default function StoryView() {
  const { locale } = useLocale();
  const t = PAGES[locale].story;
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [line, setLine] = useState<{ d: string; h: number; w: number; stops: [number, string][] } | null>(null);

  /* Lay the line out, and again whenever the page changes shape. */
  useEffect(() => {
    const el = root.current!;
    let id = 0;
    const lay = () => {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(() => {
        const o = el.getBoundingClientRect();
        const stops: [number, string][] = [];
        for (const b of el.querySelectorAll<HTMLElement>("[data-ink]")) {
          const r = b.getBoundingClientRect(), ink = b.dataset.ink!;
          stops.push([(r.top - o.top) / o.height, ink], [(r.bottom - o.top) / o.height, ink]);
        }
        setLine({ ...buildThread(el), stops });
      });
    };
    const ro = new ResizeObserver(lay);
    ro.observe(el);
    document.fonts.ready.then(lay);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [locale]);

  /* Draw it as far as the reader has come. */
  useEffect(() => {
    const p = path.current;
    if (!p || !line) return;
    const r = reach(p);
    p.style.strokeDasharray = `${r.len} ${r.len}`;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      p.style.strokeDashoffset = "0";
      return;
    }
    let id = 0, now = Number(p.dataset.at ?? 0) * r.len, last = performance.now();
    const step = (time: number) => {
      const dt = Math.min(time - last, 60);
      last = time;
      const o = root.current!.getBoundingClientRect();
      const to = r.at(innerHeight * 0.7 - o.top);
      const far = Math.abs(to - now);
      now = far < 0.5 ? to : now + (to - now) * (1 - Math.exp(-dt / 170));
      p.style.strokeDashoffset = String(r.len - now);
      p.dataset.at = String(now / r.len);
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [line]);

  const sa = SA_LANG[locale];
  return (
    <>
      <main id="main" className="inner story" ref={root}>
        {line && (
          <svg className="thread" width={line.w} height={line.h} viewBox={`0 0 ${line.w} ${line.h}`} aria-hidden focusable="false">
            <defs>
              <linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={line.h}>
                {line.stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
              </linearGradient>
            </defs>
            <path ref={path} d={line.d} stroke="url(#ink)" />
          </svg>
        )}

        <section className="band ochre open" data-ink="#f1e0c4">
          <Alpana className="hall" />
          <Strand />
          <div className="open-in">
            <h1>{t.h1}</h1>
            <p className="lead">{t.sub}</p>
          </div>
          <figure className="gem">
            <span data-fig="start" className="pin-start" />
            <blockquote>
              <p className="sa" lang={sa}>{locale === "ta" ? GITA_7_7.ta : GITA_7_7.sa}</p>
              {locale === "en" && <p className="iast" lang="sa-Latn">{GITA_7_7.iast}</p>}
              <p className="tr">{t.gem}</p>
              <cite>{t.gemRef}</cite>
            </blockquote>
            <figcaption>{t.gemNote}</figcaption>
          </figure>
        </section>

        <Voice />

        <section className="band ochre pair flip" data-ink="#f1e0c4">
          <div className="fig"><Leaf /></div>
          <div className="say"><h2>{t.leaf.h2}</h2>{t.leaf.body.map((b) => <p key={b}>{b}</p>)}</div>
        </section>

        <section className="band milk pair" data-ink="#8a3e20">
          <div className="fig">
            <div className="print" data-fig="page">
              <p className="run" aria-hidden><span>{locale === "ta" ? "1" : "१"}</span><span lang={sa}>{locale === "ta" ? "ருக்³வேத³:" : "ऋग्वेदः"}</span><span>{locale === "ta" ? "1.1.1" : "१.१.१"}</span></p>
              <p className="sa" lang={sa}>{t.voice.sa} ।</p>
            </div>
          </div>
          <div className="say"><h2>{t.press.h2}</h2>{t.press.body.map((b) => <p key={b}>{b}</p>)}</div>
        </section>

        <section className="band night pair flip" data-ink="#d9b36c">
          <div className="fig">
            <div className="handset" data-fig="phone">
              <div>
                <small>{t.voice.ref.split(",")[0]}</small>
                <p className="sa" lang={sa}>{t.voice.sa}</p>
                {t.voice.iast && <p className="iast" lang="sa-Latn">{t.voice.iast}</p>}
                <p className="tr">{t.voice.en}</p>
              </div>
            </div>
          </div>
          <div className="say">
            <h2>{t.screen.h2}</h2>
            {t.screen.body.map((b) => <p key={b}>{b}</p>)}
            <p className="fact">{t.waiting}</p>
          </div>
        </section>

        <section className="band milk why" data-ink="#8a3e20">
          <span data-fig="knot" className="knot" />
          <span data-fig="via" className="via" />
          <div className="say wide"><h2>{t.why.h2}</h2>{t.why.body.map((b) => <p key={b} className="lead">{b}</p>)}</div>
          <div className="say wide">
            <h2>{t.name.h2}</h2>
            <dl className="parts">
              {t.name.parts.map(([a, b], i) => (
                <div key={a}><dt lang={locale === "en" ? "sa-Latn" : sa}>{a}</dt><dd>{b}</dd>{i < 2 && <i aria-hidden>{i ? "=" : "+"}</i>}</div>
              ))}
            </dl>
            {t.name.body.map((b) => <p key={b}>{b}</p>)}
          </div>
        </section>

        <section className="band milk who" data-ink="#8a3e20">
          <div className="say"><h2>{t.who.h2}</h2>{t.who.body.map((b) => <p key={b} className="lead">{b}</p>)}</div>
          <ol className="steps">
            {t.who.steps.map((s, i) => <li key={s}><span data-fig="bead" className="bead" /><b className="vh">{i + 1}</b><p>{s}</p></li>)}
          </ol>
        </section>

        <section className="band ochre vows" data-ink="#f1e0c4">
          <span data-fig="via" className="via" />
          <h2>{t.vows.h2}</h2>
          <dl>{t.vows.items.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>

        <section className="band ochre days" data-ink="#f1e0c4">
          <h2>{t.days.h2}</h2>
          <ol>
            {t.days.items.map((d, i) => (
              <li key={d.title} className={i === t.days.items.length - 1 ? "next" : ""}>
                <span data-fig="bead" className="bead" />
                <div><time>{d.when}</time><h3>{fill(d.title)}</h3><p>{d.body}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="band night end" data-ink="#d9b36c">
          <span data-fig="knot" className="knot big" />
          <h2>{t.end.h2}</h2>
          <p className="lead">{t.end.body}</p>
          <Notify />
          <p><Link href="/texts">{PAGES[locale].more.texts}</Link></p>
        </section>
      </main>
      <Footer />
    </>
  );
}

/* ------------------------------------------------------------ the pearls the verse speaks of */

function Strand() {
  const c = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const canvas = c.current!;
    const host = canvas.parentElement!;
    let stop = () => {};
    let gone = false;
    (async () => {
      if (!document.createElement("canvas").getContext("webgl2")) return;
      const { Pearls } = await import("./pearls");
      await document.fonts.ready;
      if (gone) return;
      const p = new Pearls(canvas, host, host.querySelector<HTMLElement>(".pin-start")!, host.querySelector<HTMLElement>(".open-in")!);
      stop = () => p.dispose();
      setOn(true);
    })().catch((e) => console.error(e));
    return () => {
      gone = true;
      stop();
    };
  }, []);
  return <canvas ref={c} className={`strand${on ? " on" : ""}`} aria-hidden />;
}

/* ------------------------------------------------------------ the line, said in pairs */

function Voice() {
  const { locale } = useLocale();
  const t = PAGES[locale].story.voice;
  const words = t.sa.split(" ");
  const [at, setAt] = useState(-1);
  const [ran, setRan] = useState(false);
  useEffect(() => setAt(-1), [locale]);
  useEffect(() => {
    if (at < 0) return;
    const id = setTimeout(() => {
      if (at < KRAMA[locale].length - 1) setAt(at + 1);
      else {
        setAt(-1);
        setRan(true);
      }
    }, 1350);
    return () => clearTimeout(id);
  }, [at, locale]);
  // the written line joins some of the words, so a pair may light one, or two, of its pieces
  const lit = [[0], [0, 1], [1, 2], [2, 3], [3]][at] ?? [];
  return (
    <section className="band ochre pair voice" data-ink="#f1e0c4">
      <div className="fig"><span data-fig="wave" className="wave" /></div>
      <div className="say">
        <h2>{t.h2}</h2>
        <p className="sa big" lang={SA_LANG[locale]}>{words.map((w, i) => <span key={i} className={at < 0 ? "" : lit.includes(i) ? "on" : "off"}>{w} </span>)}</p>
        {t.iast && <p className="iast" lang="sa-Latn">{t.iast}</p>}
        <p className="tr">{t.en}</p>
        <cite>{t.ref}</cite>
        {t.body.map((b) => <p key={b}>{b}</p>)}
        <div className="krama">
          <button type="button" className="btn" onClick={() => setAt(0)} disabled={at >= 0}>{ran ? t.again : t.play}</button>
          <p className="now" aria-live="polite">
            {at >= 0 ? <><span lang={SA_LANG[locale]}>{KRAMA[locale][at]}</span>{locale === "en" && <em lang="sa-Latn">{KRAMA_IAST[at]}</em>}</> : <small>{t.step}</small>}
          </p>
        </div>
      </div>
    </section>
  );
}

function Leaf() {
  const { locale } = useLocale();
  const sa = PAGES[locale].story.voice.sa;
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const font = getComputedStyle(document.documentElement).getPropertyValue(locale === "ta" ? "--font-ta" : "--font-sa").trim();
    let live = true;
    document.fonts.load(`400 60px ${font}`, sa).then(() => live && c.current && drawLeaf(c.current, { lines: c.current.clientWidth < 440 ? halves(`${sa} ।`) : [`${sa} ।`], font, folio: locale === "ta" ? "1" : "१" }, 5, c.current.clientWidth < 440 ? [1100, 250] : [1800, 260]));
    return () => {
      live = false;
    };
  }, [locale, sa]);
  return <div className="oneleaf" data-fig="leaf"><canvas ref={c} role="img" aria-label={sa} /></div>;
}
