import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Tamil, Tiro_Devanagari_Hindi, Tiro_Devanagari_Sanskrit, Tiro_Tamil } from "next/font/google";
import "./globals.css";
import "./pages.css";
import Header from "@/components/Header";
import SkipLink from "@/components/SkipLink";
import { LangProvider } from "@/components/LangProvider";
import { SITE_URL } from "@/lib/site";

/* Downloaded at build time and served from this site, so no reader's request
   goes to Google. Tiro sets the texts (it was drawn for Indian classics, and
   its Latin has every letter the transliteration needs); Anek sets the rest. */
const sa = Tiro_Devanagari_Sanskrit({ subsets: ["latin", "latin-ext", "devanagari"], style: ["normal", "italic"], weight: "400", variable: "--font-sa", display: "swap" });
const hi = Tiro_Devanagari_Hindi({ subsets: ["devanagari"], weight: "400", variable: "--font-hi", display: "swap", preload: false });
const ta = Tiro_Tamil({ subsets: ["tamil"], weight: "400", variable: "--font-ta", display: "swap", preload: false });
const ui = Anek_Latin({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-ui", display: "swap" });
const uiHi = Anek_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600"], variable: "--font-ui-hi", display: "swap", preload: false });
const uiTa = Anek_Tamil({ subsets: ["tamil"], weight: ["400", "500", "600"], variable: "--font-ui-ta", display: "swap", preload: false });

const title = "Akshara — Hindu scripture, one verse at a time";
const description =
  "An iPhone app for Hindu scripture, one verse at a time, each explained in plain words: 46 complete texts in English, Hindi and Tamil, and the whole Rāmāyaṇa in English. On the App Store in February 2027.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s · Akshara" },
  description,
  openGraph: { title, description, type: "website", siteName: "Akshara", locale: "en" },
  twitter: { card: "summary_large_image", title, description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#5a2a1c", viewportFit: "cover" };

/* Applied before paint, so the text size and language never flash.
   Language: a saved choice first, else the browser's if it is Hindi or Tamil. */
const boot = `(function(){var d=document.documentElement;d.classList.add('js');try{
  d.style.setProperty('--step',localStorage.getItem('ak-step')||'1');
  var l=localStorage.getItem('ak-lang');
  if(l!=='en'&&l!=='hi'&&l!=='ta'){
    l='en';var ls=navigator.languages||[navigator.language];
    for(var i=0;i<ls.length;i++){var b=(ls[i]||'').toLowerCase().split('-')[0];
      if(b==='hi'||b==='ta'){l=b;break;} if(b==='en'){break;}}
  }
  d.lang=l;
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[sa, hi, ta, ui, uiHi, uiTa].map((f) => f.variable).join(" ")} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <LangProvider>
          <SkipLink />
          <Header />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
