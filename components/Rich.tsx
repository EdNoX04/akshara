import { Fragment } from "react";

/** The app marks emphasis as *word*, and its source notes carry bare links. */
export default function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*\n]+\*|https?:\/\/[^\s),;]+)/g).map((p, i) =>
        /^\*.+\*$/.test(p) ? <em key={i}>{p.slice(1, -1)}</em>
        : /^https?:/.test(p) ? <a key={i} href={p.replace(/\.$/, "")} rel="noopener nofollow">{decodeURI(p.replace(/\.$/, "")).replace(/^https?:\/\/(www\.)?/, "")}</a>
        : <Fragment key={i}>{p}</Fragment>
      )}
    </>
  );
}
