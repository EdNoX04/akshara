"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Footer from "@/components/Footer";
import Rich from "@/components/Rich";
import { useLocale } from "@/components/LangProvider";
import { SA_LANG, type Locale } from "@/lib/copy";
import { COUNT, NAME_AT, PAGES, SHELF, fill, type ShelfGroup, type ShelfWork } from "@/lib/pages";
import { SITE } from "@/lib/site";
import type { Pothi } from "./pothi";
import { FEELINGS, GITA_2_47, PRASHNA_2_6, inScript } from "@/lib/verses";

type Note = { m?: string; x?: string; d?: string; p?: string };
type Notes = { gloss: Record<string, string>; notes: Record<string, Note> };

/** The long notes, one file a language, fetched the first time they are wanted. */
const store: Partial<Record<Locale, Promise<Notes>>> = {};
function useNotes(l: Locale) {
  const [n, set] = useState<Notes | null>(null);
  useEffect(() => {
    let live = true;
    set(null);
    (store[l] ??= fetch(`/data/texts-${l}.json`).then((r) => r.json())).then((d) => live && set(d), () => delete store[l]);
    return () => {
      live = false;
    };
  }, [l]);
  return n;
}

const PRASHNA = { en: "Praśna Upaniṣad 2.6", hi: "प्रश्न उपनिषद् 2.6", ta: "பிரஶ்ந உபநிடதம் 2.6" };
const GITA = { en: "Bhagavad Gītā", hi: "भगवद्गीता", ta: "பகவத் கீதை" };
const ENGLISH_SO_FAR = { en: "in English so far", hi: "अभी केवल अंग्रेज़ी में", ta: "தற்போது ஆங்கிலத்தில் மட்டும்" };
const ON_LEAF = { en: "On the leaf", hi: "पत्ते पर", ta: "ஓலையில்" };

export default function TextsView() {
  const { locale } = useLocale();
  const t = PAGES[locale].texts;
  const notes = useNotes(locale);
  return (
    <>
      <main id="main" className="inner texts">
        <Asks />
        <Wall notes={notes} />
        <section className="band milk finds">
          <h2>{t.finds.h2}</h2>
          <p className="lead">{t.finds.lead}</p>
          <ol>
            {t.finds.items.map((f) => (
              <li key={f.n}>
                <b aria-hidden>{f.n}</b>
                <div><h3>{f.title}</h3><p>{f.body}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <From notes={notes} />
        <section className="band ochre gap">
          <h2>{t.gap.h2}</h2>
          <p className="lead">{t.gap.body}</p>
          <a className="btn" href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent(t.gap.subject)}&body=${encodeURIComponent(t.gap.mail)}`}>{t.gap.cta}</a>
        </section>
      </main>
      <Footer />
    </>
  );
}

/* ------------------------------------------------------------ the five questions, on five leaves */

function Asks() {
  const { locale } = useLocale();
  const t = PAGES[locale].texts;
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  const verses = useMemo(() => {
    const g = GITA[locale];
    return [
      { text: inScript(PRASHNA_2_6, locale), ref: PRASHNA[locale] },
      { text: inScript(GITA_2_47, locale), ref: `${g} 2.47` },
      ...FEELINGS.slice(0, 3).map((f) => ({ text: inScript(f.verse, locale), ref: `${g} ${f.ref}` })),
    ];
  }, [locale]);

  useEffect(() => {
    const el = root.current!;
    const steps = [...el.querySelectorAll<HTMLElement>("[data-s]")];
    let mids: number[] = [];
    let low = 0;
    let book: Pothi | null = null;
    const measure = () => {
      const words = steps[0].firstElementChild!.getBoundingClientRect();
      low = (words.bottom + scrollY) / innerHeight;
      if (book) book.low = low;
      // the words rest under the leaves, but a long answer starts higher rather than run off the screen
      for (const x of steps.slice(1)) {
        const inner = x.firstElementChild as HTMLElement;
        const want = innerHeight * (innerWidth < 760 ? 0.39 : 0.52), can = innerHeight - inner.offsetHeight - 20;
        inner.classList.toggle("long", can < want - 14); // it reaches up over a leaf, so it brings its own ground
        inner.style.top = `${Math.round(Math.min(want, can))}px`;
      }
      mids = steps.map((x) => {
        const r = x.getBoundingClientRect();
        return r.top + scrollY + r.height / 2;
      });
    };
    const place = () => {
      const y = scrollY + innerHeight / 2;
      let i = 0;
      while (i < mids.length - 1 && mids[i + 1] < y) i++;
      const a = mids[i], b = mids[i + 1] ?? a + innerHeight;
      // rest a while on each question, and turn the leaf between them
      const f = Math.min(1, Math.max(0, (y - a) / (b - a)));
      const g = Math.min(1, Math.max(0, (f - 0.1) / 0.6));
      return i - 1 + g * g * (3 - 2 * g);
    };
    // a question shows only while its leaf is at rest, so nothing swings across the words
    const fade = () => {
      const s = book?.s ?? 0;
      for (const x of steps) {
        const i = Number(x.dataset.s), d = s - i;
        const o = i === steps.length - 2 && d > 0 ? 1 : 1 - (Math.abs(d) - 0.05) / (d < 0 ? 0.14 : 0.1);
        const inner = x.firstElementChild as HTMLElement;
        inner.style.opacity = book ? String(Math.min(1, Math.max(0, o))) : "";
      }
      if (book) raf = requestAnimationFrame(fade);
    };
    let raf = 0;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);

    let stop = () => {};
    let gone = false;
    (async () => {
      if (!document.createElement("canvas").getContext("webgl2")) return;
      const css = getComputedStyle(document.documentElement);
      const font = css.getPropertyValue(locale === "ta" ? "--font-ta" : "--font-sa").trim();
      await Promise.all(verses.map((v) => document.fonts.load(`400 60px ${font}`, v.text)));
      const { Pothi: Book } = await import("./pothi");
      if (gone) return;
      const digits = locale === "ta" ? "12345" : "१२३४५";
      const p = new Book(canvas.current!, verses.map((v, i) => ({ lines: v.text.split("\n"), font, folio: digits[i] })), place, matchMedia("(prefers-reduced-motion: reduce)").matches);
      stop = () => p.dispose();
      book = p;
      p.low = low;
      root.current!.dataset.live = "1";
      setLive(true);
      fade();
    })().catch((e) => console.error(e));
    return () => {
      gone = true;
      stop();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [locale, verses]);

  return (
    <section className="asks" ref={root}>
      <canvas key={locale} ref={canvas} aria-hidden className={live ? "on" : ""} />
      <header data-s="-1">
        <div>
          <h1>{t.h1.map((l) => <span key={l} className="ln">{fill(l)}</span>)}</h1>
          <p className="lead">{t.sub}</p>
          <p className="tip">{t.hint}</p>
        </div>
      </header>
      {t.asks.map((a, i) => (
        <div key={a.q} className="ask" data-s={i}>
          <div>
            <h2><span className="num" aria-hidden>{i + 1}</span>{a.q}</h2>
            <p>{a.a}</p>
            <p className="fact">{fill(a.fact)}</p>
            <cite>{ON_LEAF[locale]}: {verses[i].ref}</cite>
          </div>
        </div>
      ))}
      <div className="ask next" data-s={t.asks.length}>
        <div>
          <h2>{t.next.h2}</h2>
          {t.next.body.map((b) => <p key={b}>{b}</p>)}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ all the books, one spine each */

const CLOTH = ["#d9a441", "#c8573a", "#2f6b66", "#e6d3a7", "#7d3350", "#8a9a4b", "#34508a", "#d98a5f"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const FIRST = (() => {
  const g = SHELF.find((x) => x.works.some((w) => /g[iī]t[aā]$/i.test(w.id) || w.n[0] === "Bhagavad Gītā"))!;
  return { g, w: g.works.find((w) => w.n[0] === "Bhagavad Gītā") ?? g.works[0] };
})();

function Wall({ notes }: { notes: Notes | null }) {
  const { locale } = useLocale();
  const t = PAGES[locale].texts.wall;
  const at = NAME_AT[locale];
  const [pick, setPick] = useState<{ w: ShelfWork; g: ShelfGroup } | null>(null);
  const state = (w: ShelfWork) => [t.todo, t.doing, t.done][w.s];
  // before anything is touched the card shows the Gītā, so it is never blank
  const shown = pick ?? FIRST;
  const n = notes?.notes[shown.w.id];
  return (
    <section className="band ochre wall" id="list">
      <div className="wall-head">
        <h2>{t.h2}</h2>
        <p className="lead">{t.lead}</p>
        <ul className="key">
          {([2, 1, 0] as const).map((s) => (
            <li key={s}><i className={`sp s${s}`} style={{ "--c": CLOTH[0], height: "2.1rem" } as React.CSSProperties} />{[t.todo, t.doing, t.done][s]} <b>{[COUNT.all - COUNT.done - COUNT.doing, COUNT.doing, COUNT.done][s]}</b></li>
          ))}
        </ul>
      </div>
      <div className="wall-body">
        <div className="racks">
          {SHELF.map((g) => (
            <section key={g.id} className="rack">
              <h3>
                <span lang={g.id === "tamil" ? "ta" : SA_LANG[locale]}>{locale === "ta" && g.id !== "tamil" ? g.title.ta : g.sa}</span>
                {locale !== "ta" && <em>{g.title[locale]}</em>}
                <small>{g.works.filter((w) => w.s === 2).length} {locale === "en" ? "of" : "/"} {g.works.length}</small>
              </h3>
              {notes && <p className="gloss"><Rich text={notes.gloss[g.id]} /></p>}
              <ul onKeyDown={(e) => {
                // one Tab stop a shelf, and the arrows go along it
                const all = [...e.currentTarget.querySelectorAll("button")], i = all.indexOf(e.target as HTMLButtonElement);
                const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
                if (to === undefined || !all[to]) return;
                e.preventDefault();
                all[to].focus();
              }}>
                {g.works.map((w, i) => {
                  const h = hash(w.id);
                  return (
                    <li key={w.id}>
                      <button
                        type="button"
                        tabIndex={(pick?.g === g ? pick.w === w : i === 0) ? 0 : -1}
                        className={`sp s${w.s}`}
                        aria-pressed={pick?.w.id === w.id}
                        aria-label={`${w.n[at]}, ${state(w)}`}
                        title={w.n[at]}
                        onClick={() => setPick({ w, g })}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setPick({ w, g })}
                        onFocus={() => setPick({ w, g })}
                        style={{ "--c": CLOTH[h % CLOTH.length], height: `${4.1 + ((h >> 4) % 9) * 0.2}rem`, width: `${1.02 + ((h >> 9) % 5) * 0.13}rem`, "--b": `${16 + ((h >> 3) % 4) * 5}%` } as React.CSSProperties}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <aside className="card" aria-live="polite" data-open={pick ? "" : undefined}>
          <button type="button" className="card-x" aria-label={PAGES[locale].nav.close} onClick={() => setPick(null)}>×</button>
          <p className="st"><i className={`dot s${shown.w.s}`} />{state(shown.w)}{shown.w.v ? ` · ${shown.w.v.toLocaleString("en-IN")} ${t.verses}` : ""}{shown.w.e ? ` · ${ENGLISH_SO_FAR[locale]}` : ""}</p>
          <h4>{shown.w.n[at]}</h4>
          {n && (
            <dl>
              {n.m && <><dt>{t.meaning}</dt><dd><Rich text={n.m} /></dd></>}
              {n.x && <><dt>{t.size}</dt><dd><Rich text={n.x} /></dd></>}
              {n.d && <><dt>{t.age}</dt><dd><Rich text={n.d} /></dd></>}
            </dl>
          )}
          {!pick && <p className="empty">{t.pick}</p>}
        </aside>
      </div>
      <p className="fine">{t.note}</p>
    </section>
  );
}

/* ------------------------------------------------------------ where each text comes from */

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function From({ notes }: { notes: Notes | null }) {
  const { locale } = useLocale();
  const t = PAGES[locale].texts.from;
  const w = PAGES[locale].texts.wall;
  const at = NAME_AT[locale];
  const [q, setQ] = useState("");
  const rows = useMemo(() => SHELF.flatMap((g) => g.works.filter((x) => x.s > 0)).sort((a, b) => (b.c ?? 0) - (a.c ?? 0)), []);
  const hits = rows.filter((r) => !q.trim() || r.n.some((n) => plain(n).includes(plain(q.trim()))));
  const half = Math.ceil(hits.length / 2);
  const mark = useCallback((c: number) => <span className="mk" role="img" aria-label={t.marks[c]} title={t.marks[c]}>{[0, 1].map((i) => <i key={i} className={i < c ? "on" : ""} />)}</span>, [t]);
  return (
    <section className="band milk from">
      <h2>{t.h2}</h2>
      <p className="lead">{t.lead}</p>
      <ul className="marks">{[2, 1, 0].map((c) => <li key={c}>{mark(c)}{t.marks[c]}</li>)}</ul>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} />
      <div className="cols">
        {[hits.slice(0, half), hits.slice(half)].map((col, k) => col.length > 0 && (
          <div className="rows" key={k}>
            {col.map((r) => (
              <details key={r.id} name="from">
                <summary>
                  <span className="nm">{r.n[at]}</span>
                  {r.s === 1 && <span className="tag">{w.doing}</span>}
                  <span className="sh">{t.short[r.c ?? 0]}</span>
                  {mark(r.c ?? 0)}
                </summary>
                <div className="src">{notes ? (notes.notes[r.id]?.p ?? "").split("\n\n").map((p, i) => <p key={i}><Rich text={p} /></p>) : <p>{t.loading}</p>}</div>
              </details>
            ))}
          </div>
        ))}
      </div>
      {!hits.length && <p className="empty">{t.none}</p>}
    </section>
  );
}
