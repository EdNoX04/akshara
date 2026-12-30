import "@/app/fonts.css";
import "@/app/globals.css";
import "@/app/pages.css";
import Header from "@/components/Header";
import SkipLink from "@/components/SkipLink";
import { LangProvider } from "@/components/LangProvider";
import type { Locale } from "@/lib/copy";
import letters from "@/lib/letters.json";

/* Applied before paint. The text size, so it never jumps; whether the first page
   is laid out for the 3D scene (Journey.tsx takes it back if the scene cannot
   start); and the language: an
   address without one goes to a saved choice first, else to the browser's own
   language if that is Hindi or Tamil. An address with a language is kept. */
const boot = `(function(){var d=document.documentElement;d.classList.add('js');try{
  d.style.setProperty('--step',localStorage.getItem('ak-step')||'1');
  var p=location.pathname;
  if(/^\\/((hi|ta)\\/?)?$/.test(p)&&window.WebGL2RenderingContext&&window.DecompressionStream&&!/[?&]flat/.test(location.search))d.classList.add('has3d');
  if(/^\\/(hi|ta)(\\/|$)/.test(p))return;
  var l=localStorage.getItem('ak-lang');
  if(l!=='en'&&l!=='hi'&&l!=='ta'){
    l='en';var ls=navigator.languages||[navigator.language];
    for(var i=0;i<ls.length;i++){var b=(ls[i]||'').toLowerCase().split('-')[0];
      if(b==='hi'||b==='ta'){l=b;break;} if(b==='en'){break;}}
  }
  if(l!=='en')location.replace('/'+l+(p==='/'?'':p)+location.search+location.hash);
}catch(e){}})();`;

/**
 * The page around every page, in one language. The letters are served from this
 * site, so no reader's request goes to a font service: Tiro sets the texts (it
 * was drawn for Indian classics, and its Latin has every letter the
 * transliteration needs), Anek sets the rest. art/letters/make.mjs cuts them
 * down; the two that the first screen needs are asked for at once.
 */
export default function Shell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {letters[locale].map((f) => <link key={f} rel="preload" as="font" type="font/woff2" href={f} crossOrigin="anonymous" />)}
      </head>
      <body>
        <LangProvider locale={locale}>
          <SkipLink />
          <Header />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
