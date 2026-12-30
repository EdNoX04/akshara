/* Every word the site can show, read straight from its source files. */
import fs from "node:fs";
import path from "node:path";

export const site = path.resolve(decodeURIComponent(new URL("../..", import.meta.url).pathname));
const PLACES = ["lib", "components", "app", "public/data"];
const INDIC = /[\u0900-\u097F\u0B80-\u0BFF\u1CD0-\u1CFF\uA8E0-\uA8FF]/;

function files(dir) {
  return fs.readdirSync(path.join(site, dir), { withFileTypes: true }).flatMap((e) => {
    const p = `${dir}/${e.name}`;
    return e.name.startsWith("._") ? [] : e.isDirectory() ? files(p) : /\.(tsx?|json)$/.test(e.name) ? [p] : [];
  });
}

export function read() {
  const text = PLACES.flatMap(files).map((f) => fs.readFileSync(path.join(site, f), "utf8")).join("\n");
  const words = new Set(), chars = new Set(text);
  // quotes, brackets and markup never change how the letters beside them join
  for (const w of text.split(/[\s"'`<>{}[\]\\/*|,;=]+/)) if (INDIC.test(w)) words.add(w);
  return { words: [...words].sort(), chars };
}
