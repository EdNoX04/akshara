"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale, Copy } from "@/lib/copy";
import { SITE_URL } from "@/lib/site";
import { inScript, type Verse } from "@/lib/verses";
import { H, W, drawCard } from "./card";

type Made = { file: File; show: string; save: string };

/** The verse on screen as a picture, to send to one person or keep. Made in the browser; nothing is uploaded. */
export default function SendVerse({ verse, cite, name, locale, t }: { verse: Verse; cite: string; name: string; locale: Locale; t: Copy["card"] }) {
  const box = useRef<HTMLDialogElement>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [copied, setCopied] = useState(false);

  // the file has to be ready before the button is pressed: Safari only shares inside the tap itself
  const open = async () => {
    box.current?.showModal();
    const c = document.createElement("canvas");
    await drawCard(c, verse, cite, locale);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.92));
    if (!blob) return;
    const file = new File([blob], `akshara-${name}-${locale}.jpg`, { type: "image/jpeg" });
    setMade({ file, show: c.toDataURL("image/jpeg", 0.92), save: URL.createObjectURL(file) });
  };
  useEffect(() => () => void (made && URL.revokeObjectURL(made.save)), [made]);
  // the picture is ready: the keyboard starts at the first thing to do with it
  useEffect(() => void (made && box.current?.querySelector<HTMLElement>(".acts .btn")?.focus()), [made]);
  const shut = () => box.current?.close();

  const canSend = !!made && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [made.file] });
  const send = async () => {
    try {
      if (made) await navigator.share({ files: [made.file] });
    } catch {
      /* closed the share sheet */
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${inScript(verse, locale)}\n\n${verse[locale]}\n\n${cite}\n${SITE_URL}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      /* no clipboard: the words are on the page to select by hand */
    }
  };

  return (
    <>
      <button type="button" className="textbtn send" aria-haspopup="dialog" onClick={open}>{t.ask}</button>
      <dialog ref={box} className="sending" aria-label={t.title} onClick={(e) => e.target === box.current && shut()} onClose={() => setMade(null)}>
        <div>
          <div className="picture" style={{ aspectRatio: `${W} / ${H}` }}>{made && <img src={made.show} alt={t.alt} width={W} height={H} />}</div>
          <div className="acts">
            <h2>{t.title}</h2>
            {canSend && <button type="button" className="btn" onClick={send}>{t.send}</button>}
            <a className={canSend ? "btn ghost" : "btn"} href={made?.save} download={made?.file.name} aria-disabled={!made}>{t.save}</a>
            <button type="button" className="textbtn" onClick={copy}>{copied ? t.copied : t.copy}</button>
            <button type="button" className="textbtn" onClick={shut}>{t.close}</button>
            <span className="vh" role="status">{copied ? t.copied : ""}</span>
          </div>
        </div>
      </dialog>
    </>
  );
}
