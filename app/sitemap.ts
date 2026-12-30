import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/copy";
import { inLang } from "@/lib/paths";
import { SITE_URL } from "@/lib/site";

const url = (l: (typeof LOCALES)[number], r: string) => `${SITE_URL}${inLang(l, r)}`.replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  // every page in each language, and where its other two languages are
  const three = ["/", "/texts", "/story", "/legal"].flatMap((r) =>
    LOCALES.map((l) => ({
      url: url(l, r),
      lastModified: now,
      priority: r === "/" ? 1 : 0.7,
      alternates: { languages: Object.fromEntries(LOCALES.map((k) => [k, url(k, r)])) },
    })),
  );
  // the full legal texts are in English only
  const one = ["/privacy", "/terms", "/licences"].map((r) => ({ url: url("en", r), lastModified: now, priority: 0.4 }));
  return [...three, ...one];
}
