import type { Metadata } from "next";
import { COPY, type Locale } from "./copy";
import { PAGES, fill } from "./pages";
import { inLang } from "./paths";
import { SITE_URL } from "./site";

/*
 * What a search result or a shared link says about each page, in the page's
 * own language, and how the three languages point at one another.
 */

const BRAND: Record<Locale, string> = { en: "Akshara", hi: "अक्षर", ta: "அக்ஷரா" };
const HOME: Record<Locale, string> = {
  en: "Akshara — Hindu scripture, one verse at a time",
  hi: "अक्षर — हिन्दू धर्मग्रन्थ, एक-एक श्लोक करके",
  ta: "அக்ஷரா — இந்து சமய நூல்கள், ஒவ்வொரு சுலோகமாக",
};
const HOME_EN =
  "An iPhone app for Hindu scripture, one verse at a time, each explained in plain words: 46 complete texts in English, Hindi and Tamil, and the whole Rāmāyaṇa in English. On the App Store in February 2027.";
/** The longer English lines for the three pages with a translation. */
const EN: Record<string, string> = {
  "/texts": "307 books on the list and 47 finished: the five questions every Hindu scripture passes before it goes into Akshara, and the edition each one was read against.",
  "/story": "How one line of scripture went from a voice to a palm leaf to a printed page to your phone, and what Akshara promises to do with it.",
  "/legal": "Akshara's privacy policy, terms and licences, each in three plain sentences, with the full text behind them.",
};
const OG_LOCALE: Record<Locale, string> = { en: "en", hi: "hi_IN", ta: "ta_IN" };

/** The picture a shared link shows, with the first page's words drawn into it. */
const picture = (l: Locale) => [{ url: `/share/${l}.jpg`, width: 1200, height: 630, alt: COPY[l].hero.h1.join(" ") }];

export function titleOf(l: Locale, path: string) {
  const p = PAGES[l];
  const t = path === "/texts" ? p.texts.title : path === "/story" ? p.story.title : path === "/legal" ? p.legal.title : p.legal.tabs[path.slice(1) as "privacy"];
  return path === "/" ? HOME[l] : t ? `${t} · ${BRAND[l]}` : null;
}

function about(l: Locale, path: string) {
  const p = PAGES[l];
  if (path === "/") return l === "en" ? HOME_EN : `${COPY[l].hero.sub} ${COPY[l].hero.when}${l === "hi" ? "।" : "."}`;
  return l === "en" ? EN[path] : fill(path === "/texts" ? p.texts.sub : path === "/story" ? p.story.sub : p.legal.lead);
}

/** For the pages that exist in all three languages. */
export function meta(l: Locale, path: "/" | "/texts" | "/story" | "/legal"): Metadata {
  const title = titleOf(l, path)!;
  const description = about(l, path);
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "website", siteName: BRAND[l], locale: OG_LOCALE[l], url: inLang(l, path), images: picture(l) },
    twitter: { card: "summary_large_image", title, description, images: picture(l) },
    alternates: { canonical: inLang(l, path), languages: { en: path, hi: inLang("hi", path), ta: inLang("ta", path), "x-default": path } },
  };
}

/** The full legal texts are in English only; the Hindi and Tamil addresses point back to them. */
export function metaLegal(l: Locale, path: "/privacy" | "/terms" | "/licences", description: string): Metadata {
  const title = titleOf(l, path)!;
  return { metadataBase: new URL(SITE_URL), title: { absolute: title }, description, openGraph: { title, description, siteName: BRAND[l], url: path, images: picture(l) }, alternates: { canonical: path } };
}
