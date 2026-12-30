"use client";

import { SITE } from "@/lib/site";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BOOKS_12, SA_LANG, SHELF_IDS, SHELVES, type Locale } from "@/lib/copy";
import { FEELINGS, GITA_2_47, PRASHNA_2_6, SHVET_4_5, inScript, type Verse } from "@/lib/verses";
import { useLocale, useT } from "@/components/LangProvider";
import L from "@/components/L";
import Notify from "@/components/Notify";
import { PAGES, fill } from "@/lib/pages";
import type { Stage as StageT, StageText } from "./engine";
import SendVerse from "./SendVerse";
import { TOUR } from "./tour";
import WORD from "@/lib/word.json";
import { SUTRAS } from "./sutras";

type World = "red" | "white" | "black";

const stageText = (l: Locale): StageText => ({
  books: BOOKS_12.map((b) => ({ title: b.label[l], sub: l === "en" ? b.sub : "", cloth: "", tamil: l === "en" && !!b.tamil })),
});

/** `why` texts mark a phrase with *stars*. */
const starred = (s: string) => s.split("*").map((x, i) => (i % 2 ? <em key={i}>{x}</em> : x));

export default function Journey({ verses }: { verses: Record<string, number> }) {
  const t = useT();
  const { locale } = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<StageT | null>(null);
  const localeNow = useRef(locale);
  localeNow.current = locale;
  const [has3d, setHas3d] = useState(false);
  const [book, setBook] = useState(0);
  const [feeling, setFeeling] = useState(0);
  const [sutra, setSutra] = useState(0);
  const [beat, setBeat] = useState(0);
  const [tour, setTour] = useState(0);

  /* The page works without any of this: the 3D arrives after the words. */
  useEffect(() => {
    let dead = false;
    let made: StageT | null = null;
    const root = document.documentElement;
    const fail = () => {
      root.classList.remove("has3d");
      setHas3d(false);
      document.querySelectorAll<HTMLElement>("[data-fade]").forEach((e) => {
        e.style.opacity = "";
        e.style.pointerEvents = "";
      });
    };
    const flat = new URLSearchParams(location.search).has("flat");
    (async () => {
      // the boot script in Shell.tsx has done this already if this is the first page
      if (window.WebGL2RenderingContext && "DecompressionStream" in window && !flat) root.classList.add("has3d");
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe || !("DecompressionStream" in window) || flat) return fail();
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      const engine = await import("./engine").catch(() => null);
      if (dead || !canvas.current) return;
      if (!engine) return fail();
      try {
        made = new engine.Stage(canvas.current, localeNow.current, stageText(localeNow.current), {
          onReady: () => setHas3d(true),
          onFail: () => {
            made?.dispose();
            stage.current = null;
            fail();
          },
          onBook: setBook,
          onSutra: setSutra,
          onTour: setTour,
          onBeat: setBeat,
          onWorld: (w: World) => root.setAttribute("data-world", w),
        });
        stage.current = made;
        if (process.env.NODE_ENV !== "production" || location.hostname === "localhost") (window as unknown as { __stage: StageT }).__stage = made;
      } catch (e) {
        console.error(e);
        fail();
      }
    })();
    return () => {
      dead = true;
      made?.dispose();
      stage.current = null;
      root.classList.remove("has3d");
      for (const a of ["data-world", "data-lit", "data-gold"]) root.removeAttribute(a);
    };
  }, []);

  useEffect(() => {
    void stage.current?.setLocale(locale, stageText(locale));
  }, [locale]);

  /* --- the wheel: drag, arrows on screen, arrow keys --- */
  const drag = useRef<{ x: number; t: number; id: number; on: boolean } | null>(null);
  const step = useCallback((d: number) => {
    if (stage.current && document.documentElement.classList.contains("has3d")) stage.current.stepBook(d);
    else setBook((b) => (b + d + BOOKS_12.length) % BOOKS_12.length);
  }, []);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { x: e.clientX, t: performance.now(), id: e.pointerId, on: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < 6) return;
      d.on = true;
      stage.current?.dragStart();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    stage.current?.drag(dx, (now - d.t) / 1000);
    d.x = e.clientX;
    d.t = now;
  };
  const onUp = () => {
    if (drag.current?.on) stage.current?.dragEnd();
    drag.current = null;
  };

  const strike = () => {
    if (stage.current && has3d) stage.current.strike();
    else setSutra((n) => (n >= SUTRAS.length ? 1 : n + 1));
  };

  // on a phone the shelves start closed, so that a long list of names is not a wall
  const [narrow, setNarrow] = useState(false);
  const [shelf, setShelf] = useState("");
  useEffect(() => {
    const q = matchMedia("(max-width: 759px)");
    const on = () => setNarrow(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);

  const b = BOOKS_12[book] ?? BOOKS_12[0];
  const f = FEELINGS[feeling];
  const word = WORD[locale === "ta" ? "ta" : "dv"];
  const sa = SA_LANG[locale];
  const shelves = SHELVES[locale];
  const lines = useCallback((s: string) => s.split("\n").map((x, i) => <span key={i} className="ln">{x}</span>), []);
  // after the dawn the page is back where it began
  const world: World = beat < 6 || beat > 13 ? "red" : beat < 10 ? "white" : "black";
  const struck = useMemo(() => SUTRAS.slice(0, sutra), [sutra]);

  const Label = ({ w }: { w: World }) => (
    <p className="world">
      <span lang={sa}>{t.world[w].sa}</span>
      <span>{t.world[w].god ? `${t.world[w].god}, ${t.world[w].act}` : t.world[w].act}</span>
    </p>
  );
  const Sanskrit = ({ v, className }: { v: Verse; className?: string }) => (
    <p className={`sa ${className ?? ""}`} lang={sa}>{lines(inScript(v, locale))}</p>
  );

  return (
    <>
      <canvas ref={canvas} className="stage" aria-hidden />
      <div className="mist" aria-hidden />

      <nav className="rail" aria-label={t.nav.label}>
        {(["red", "white", "black"] as World[]).map((w) => (
          <a key={w} href={`#${w === "red" ? "brahma" : w === "white" ? "vishnu" : "shiva"}`} aria-current={world === w ? "true" : undefined}>
            <i className={w} aria-hidden />
            <span lang={sa}>{t.world[w].sa}</span>
          </a>
        ))}
      </nav>

      <main id="main" className="journey" onFocus={(e) => e.target.matches(":focus-visible") && stage.current?.reveal(e.target)}>
        {/* ------------------------------------------------ red */}
        <section className="beat red title" data-beat>
          {/* the word in plain clay, just where the golden one will stand */}
          <svg className="flat-word" viewBox={`0 0 ${word.w * 1000} ${word.h * 1000}`} style={{ "--w": word.w } as React.CSSProperties} aria-hidden focusable="false"><path d={word.d} /></svg>
          <div className="text" data-fade>
            <h1>{t.hero.h1[0]}<br />{t.hero.h1[1]}</h1>
            <div className="hero-side">
              <p className="sub">{t.hero.sub}</p>
              <p className="ctas">
                <a className="btn" href="#launch">{t.hero.cta}</a>
                <span className="when">{t.hero.when}</span>
              </p>
            </div>
          </div>
          <p className="hint" data-fade>{t.hero.hint}</p>
        </section>

        <section className="beat red brahma" id="brahma" data-beat>
          <div className="text" data-fade>
            <Label w="red" />
            <h2 className="vh">{t.colours.say}</h2>
            <blockquote>
              <Sanskrit v={SHVET_4_5} className="sm" />
              {locale === "en" && <p className="iast">{SHVET_4_5.iast}</p>}
              <p className="tr">{SHVET_4_5[locale]}</p>
              <cite>{t.colours.ref}</cite>
            </blockquote>
            <p className="after">{t.colours.note}</p>
          </div>
        </section>

        <section className="beat red" data-beat>
          <div className="text" data-fade>
            <h2 className="step">{t.verse.original}</h2>
            <Sanskrit v={GITA_2_47} className="big" />
            {locale === "en" && <p className="iast">{lines(GITA_2_47.iast)}</p>}
            <cite>{t.verse.ref}</cite>
          </div>
        </section>

        <section className="beat red" data-beat>
          <div className="text" data-fade>
            <h2 className="step">{t.verse.meaning}</h2>
            <p className="tr big">{lines(GITA_2_47[locale])}</p>
          </div>
        </section>

        <section className="beat red" data-beat>
          <div className="text" data-fade>
            <h2 className="step">{t.verse.note}</h2>
            <p className="note">{GITA_2_47.note[locale]}</p>
            <p className="dim">{t.verse.noteLead}</p>
          </div>
        </section>

        <section className="beat red hold tour" data-beat data-hold>
          <div className="pin">
            <div className="text" data-fade>
              <h2>{t.phone.h2}</h2>
              <div className="chips" role="group" aria-label={t.phone.group}>
                {t.phone.tour.map((x, i) => (
                  <button key={x.name} type="button" aria-pressed={tour === i} onClick={() => (stage.current && has3d ? stage.current.turnTo(i) : setTour(i))}>{x.name}</button>
                ))}
              </div>
              <div className="lines" aria-live="polite">
                {t.phone.tour.map((x, i) => <p key={x.name} aria-hidden={tour !== i} className={tour === i ? "on" : ""}>{x.line}</p>)}
              </div>
            </div>
            <img className="flat-phone" src={`/app/${TOUR[tour]}-${locale}.webp`} alt={t.phone.tour[tour].alt} width={860} height={1869} loading="lazy" />
          </div>
        </section>

        {/* ------------------------------------------------ white */}
        <section className="beat white far" id="vishnu" data-beat>
          <div className="text" data-fade>
            <Label w="white" />
            <h2>{t.whole.h2}</h2>
            <p>{t.whole.body}</p>
            <blockquote>
              <p className="tr">{PRASHNA_2_6[locale].split("\n")[0].replace(/[:;,]$/, ".")}</p>
              <cite>{t.whole.ref}</cite>
            </blockquote>
          </div>
        </section>

        <section className="beat white hold" data-beat data-hold>
          <div
            className="wheel"
            data-fade="6.68,6.94,7.16,7.4"
            data-drag
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") step(1);
              else if (e.key === "ArrowLeft") step(-1);
              else return;
              e.preventDefault();
            }}
          >
            <div className="wheel-top">
              <h2>{t.wheel.h2}</h2>
              <p>{t.wheel.how}</p>
            </div>
            <div className="wheel-foot">
              <button type="button" className="round" onClick={() => step(-1)} aria-label={t.wheel.prev}><Arrow back /></button>
              <div className="book" aria-live="polite">
                <h3>{b.name[locale]}</h3>
                <p className="extent">{b.extent[locale]}</p>
                <p>{b.line[locale]}</p>
              </div>
              <button type="button" className="round" onClick={() => step(1)} aria-label={t.wheel.next}><Arrow /></button>
            </div>
          </div>
        </section>

        <section className="beat white list" data-beat>
          <div className="text wide" data-fade>
            <div className="row">
              <h2>{t.list.h2}</h2>
              <p className="lead">{t.list.lead}</p>
            </div>
            <dl className={`shelves${narrow ? " folded" : ""}`}>
              {shelves.map((s) => (
                <div key={s.name}>
                  <dt>
                    {narrow ? (
                      <button type="button" aria-expanded={shelf === s.name} onClick={() => setShelf(shelf === s.name ? "" : s.name)}>
                        {s.name} <small>{s.works.length}</small>
                      </button>
                    ) : s.name}
                  </dt>
                  <dd hidden={narrow && shelf !== s.name}>
                    <ul>
                      {s.works.map((w, j) => (
                        <li key={w}><span>{w}</span> <i aria-hidden /> <b>{verses[SHELF_IDS[s.id][j]].toLocaleString("en-IN")}</b></li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="begin">
              <p>{t.list.begin}</p>
              <a className="btn" href="#launch">{t.list.cta}</a>
            </div>
            <div className="row adding">
              <h3>{t.list.adding}</h3>
              <div>
                <p>{t.list.addingBody}</p>
                <p><L className="go" href="/texts#list">{fill(PAGES[locale].doors.texts)}</L></p>
              </div>
            </div>
          </div>
        </section>

        <section className="beat white hold" data-beat data-hold>
          <div className="text feel" data-fade>
            <h2>{t.feel.h2}</h2>
            <p>{t.feel.lead}</p>
            <div className="chips" role="group" aria-label={t.feel.group}>
              {FEELINGS.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={feeling === i}
                  onClick={() => {
                    setFeeling(i);
                    stage.current?.feel();
                  }}
                >
                  {x.name[locale]}
                </button>
              ))}
            </div>
            <div className="answer" key={f.id} aria-live="polite">
              <p className="sa" lang={sa}>{lines(inScript(f.verse, locale))}</p>
              <p className="tr">{f.verse[locale]}</p>
              <p className="why">{starred(f.why[locale])}</p>
              <cite>{t.feel.ref} {f.ref}</cite>
              <SendVerse verse={f.verse} cite={`${t.feel.ref} ${f.ref}`} name={f.id} locale={locale} t={t.card} />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ black */}
        <section className="beat black far" id="shiva" data-beat>
          <div className="text" data-fade>
            <Label w="black" />
            <h2>{t.quiet.h2}</h2>
            <p>{t.quiet.body}</p>
            <ul className="three">
              {t.quiet.three.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        </section>

        <section className="beat black drum" data-beat data-lead>
          <div className="pin">
            <div className="text" data-fade="10.62,10.86,11.63,11.74">
              <h2>{t.drum.h2}</h2>
              <p>{t.drum.body}</p>
              <cite>{t.drum.ref}</cite>
              <div className="strokes">
                <button type="button" className="btn ghost" onClick={strike}>{sutra ? t.drum.again : t.drum.strike}</button>
                <p className="stroke" aria-live="polite">
                  {sutra > 0 && (
                    <>
                      <span lang={sa}>{(locale === "ta" ? SUTRAS[sutra - 1].ta : SUTRAS[sutra - 1].sa).join(" ")} {locale === "ta" ? SUTRAS[sutra - 1].endTa : SUTRAS[sutra - 1].end}</span>
                      <small>{sutra === SUTRAS.length ? t.drum.done : `${t.drum.count} ${sutra} / ${SUTRAS.length}`}</small>
                    </>
                  )}
                </p>
              </div>
              <span className="tally" aria-hidden>{SUTRAS.map((_, i) => <i key={i} className={i < struck.length ? "on" : ""} />)}</span>
            </div>
          </div>
        </section>

        <section className="beat black right" data-beat>
          <div className="text" data-fade>
            <h2>{t.source.h2}</h2>
            {t.source.body.map((p) => <p key={p}>{p}</p>)}
            <p><a href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent(t.source.subject)}`}>{t.source.report}</a></p>
            <p><L className="go" href="/texts">{PAGES[locale].more.texts}</L></p>
          </div>
        </section>

        <section className="beat black title name" data-beat>
          <div className="text" data-fade>
            <p className="sa" lang={sa}>{t.name.sa}</p>
            {t.name.iast && <p className="iast">{t.name.iast}</p>}
            <h2 className="tr">{t.name.en}</h2>
            <cite>{t.name.ref}</cite>
            <p>{t.name.body}</p>
          </div>
        </section>

        {/* ------------------------------------------------ red again */}
        <section className="beat red progress" data-beat>
          <div className="text wide" data-fade>
            <h2>{t.stage.h2}</h2>
            <ol>
              {t.stage.steps.map((s) => (
                <li key={s.when} className={s.state} aria-current={s.state === "now" ? "step" : undefined}>
                  <Lamp state={s.state} />
                  <span className="when">{s.when}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
            <p><L className="go" href="/story">{PAGES[locale].more.story}</L></p>
          </div>
        </section>

        <section className="beat red launch" id="launch" data-beat>
          <div className="text" data-fade id="launch-mail">
            <h2>{t.launch.h2}</h2>
            <p>{t.launch.body}</p>
            <Notify />
            <p className="dim">{t.launch.platform}</p>
          </div>
          <img className="flat-phone" src={`/app/today-${locale}.webp`} alt={t.launch.alt} width={860} height={1869} loading="lazy" />
        </section>
      </main>
    </>
  );
}

/** A clay lamp, lit for what is done and what is under way. */
function Lamp({ state }: { state: string }) {
  // the 3D stands a real one in a niche here; the drawing is for pages without it
  const lit = state !== "next";
  return (
    <span className="lamp" data-lamp={state} aria-hidden>
    <svg width="58" height="62" viewBox="0 0 58 62" fill="none" aria-hidden>
      {lit && (
        <g className="flame">
          <path d="M46 34c-5.200-3.400-6-9.400-3.200-14.600C44.400 16.400 46.600 13 46.200 7c5 4.600 8.200 10.200 8 16.400-.1 5-3 9-8.200 10.600Z" fill="#f59a23" />
          <path d="M46.400 33.600c-2.800-2-3.400-5.400-1.800-8.600 1-2 2.200-3.600 2.400-6.400 2.600 2.800 3.800 6 3.600 9.200-.2 2.800-1.600 4.800-4.200 5.800Z" fill="#fff0b8" />
        </g>
      )}
      <path d="M43.500 37.500 47 32.500" stroke={lit ? "#3a0d06" : "#fff2df"} strokeWidth="2" strokeLinecap="round" />
      <path d="M2 36.500c4.500 3.200 12 4.500 21 4.500 11.500 0 20.500-2.200 30-6.800-1.600 11.800-9.600 19.200-20.600 20.900l1.400 4.200H16.600l1.400-4.300C9.400 52.800 3.400 46 2 36.500Z" fill={lit ? "#c8602b" : "none"} stroke={lit ? "#ffd9a8" : "#fff2df"} strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M8.500 46.500c8 4 25 4.300 36-1.500" stroke={lit ? "#ffd9a8" : "#fff2df"} strokeWidth="1.200" strokeLinecap="round" strokeDasharray="0.100 4.200" />
    </svg>
    </span>
  );
}

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={back ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 11h13M12 6l5 5-5 5" />
    </svg>
  );
}
