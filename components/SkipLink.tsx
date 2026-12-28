"use client";

import { useT } from "./LangProvider";

export default function SkipLink() {
  return <a className="skip" href="#main">{useT().skip}</a>;
}
