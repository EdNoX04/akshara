/* Runs before every build: says which words are newer than the letters. Never stops the build. */
import fs from "node:fs";
import path from "node:path";
import { read, site } from "./words.mjs";

const seen = new Set(fs.readFileSync(path.join(site, "art/letters/seen.txt"), "utf8").split("\n"));
const fresh = read().words.filter((w) => !seen.has(w));
if (fresh.length) console.warn(`⚠ ${fresh.length} words are newer than the letters in public/fonts, so some may not join well: ${fresh.slice(0, 8).join(" ")}\n  Run: node art/letters/make.mjs`);
