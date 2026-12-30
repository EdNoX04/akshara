"use client";

import Link from "next/link";
import { inLang } from "@/lib/paths";
import { useLocale } from "./LangProvider";

/** A link to another page of this site, in the language being read. */
export default function L({ href, ...rest }: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={inLang(useLocale().locale, href)} {...rest} />;
}
