"use client";

import { useState } from "react";
import { SITE } from "@/lib/site";
import { inLang } from "@/lib/paths";
import { useLocale, useT } from "./LangProvider";

/** For someone who is not ready to write: pass the page on instead. */
function Share() {
  const t = useT().notify;
  const { locale } = useLocale();
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = `${location.origin}${inLang(locale, "/")}`;
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url });
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 2400);
    } catch {
      /* closed the share sheet, or no clipboard */
    }
  };
  return (
    <p className="share">
      {t.shareAsk} <button type="button" className="textbtn" onClick={share}>{done ? t.shared : t.share}</button>
      <span className="vh" role="status">{done ? t.shared : ""}</span>
    </p>
  );
}

type State = "idle" | "sending" | "done" | "error";

/**
 * Launch-day sign-up. With SITE.waitlistEndpoint set it is a real form. Until
 * then it opens an email already written in the reader's language, and shows
 * the address to copy for in-app browsers where mailto links do nothing.
 */
export default function Notify() {
  const t = useT().notify;
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [copied, setCopied] = useState(false);
  /* Honeypot: a person never fills this in, bots fill everything. */
  const [trap, setTrap] = useState("");

  if (!SITE.waitlistEndpoint) {
    const href = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`;
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(SITE.contactEmail);
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      } catch {
        /* no clipboard: the address is on screen to select by hand */
      }
    };
    return (
      <div className="notify">
        <a className="btn" href={href}>{t.write}</a>
        <p className="fine">{t.hint}</p>
        <p className="fine">
          {t.or} <span className="addr">{SITE.contactEmail}</span>{" "}
          <button type="button" className="textbtn" onClick={copy}>{copied ? t.copied : t.copy}</button>
          <span className="vh" role="status">{copied ? t.copied : ""}</span>
        </p>
        <Share />
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (trap) return setState("done");
    const value = email.trim();
    if (value.length < 5 || value.length > 254 || !value.includes("@")) return setState("error");
    setState("sending");
    try {
      const res = await fetch(SITE.waitlistEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: value }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") return <p className="notify done" role="status">{t.done}</p>;

  return (
    <div className="notify">
      <form onSubmit={submit}>
        <label className="vh" htmlFor="n-email">{t.email}</label>
        <input className="vh" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
        <input id="n-email" type="email" required maxLength={254} autoComplete="email" placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "sending"} />
        <button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? t.sending : t.button}</button>
      </form>
      {state === "error" && (
        <p className="fine" role="alert">{t.error} <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a></p>
      )}
      <p className="fine">{t.fine}</p>
      <Share />
    </div>
  );
}
