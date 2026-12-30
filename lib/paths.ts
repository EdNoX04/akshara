import type { Locale } from "./copy";

/*
 * English lives at /, Hindi at /hi and Tamil at /ta, page for page.
 */

export const localeOf = (path: string): Locale => (/^\/(hi|ta)(?=\/|$)/.exec(path)?.[1] as Locale | undefined) ?? "en";

/** The address without its language: /ta/texts is /texts. */
export const bare = (path: string) => path.replace(/^\/(hi|ta)(?=\/|$)/, "") || "/";

/** An address on this site in the given language: ("hi", "/#launch") is /hi#launch. */
export const inLang = (l: Locale, href: string) => (l === "en" ? href : `/${l}${href}`.replace(/^(\/..)\/(?=[#?]|$)/, "$1"));
