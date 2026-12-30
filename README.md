# अक्षर · Akshara

**The imperishable library.** The Hindu shelf of **Alexandria** — a library of the world's sacred texts, rebuilt.

*Akṣara* means two things at once in Sanskrit: **that which does not decay**, and **the syllable** — the written word. A library of texts that have outlived three thousand years of empires could not be called anything else.

---

## The editorial law — three lenses, never mixed

Every claim on this site is marked with the lens it is being read through.

| Lens | What it holds |
|---|---|
| **Scriptural / Mythological** | What the text actually says, on its own terms. |
| **Symbolic / Philosophical** | What the tradition understands it to *mean*. |
| **Historical / Scholarly** | What archaeology and textual criticism can establish. |

A story can be historically late, symbolically profound, and devotionally alive at once. Confusing the lenses produces fundamentalism (myth read as history) or cynicism (symbol read as falsehood). Separating them produces wisdom.

**Every course ends with a Scientific Coda** — a stage that sorts the tradition's claims into *corroborated*, *open*, and *contradicted*, naming real studies and real scholarly disagreements. Including the contradicted ones. That section is the reason to trust the rest.

---

## What the site is now

An introduction to the Akshara app (App Store, February 2027).

**The first page** follows a line of the Śvetāśvatara Upaniṣad (4.5), "red, white
and black", through three worlds, drawn live in 3D as you scroll:

- **Red, Brahmā.** A wall washed with red ochre, with a rice-paste drawing on it.
  The word अक्षर stands on the wall in gold leaf, and the visitor carries the lamp. A lotus opens while Gītā 2.47 is given, then said
  plainly, then explained. The app rises out of it.
- **White, Viṣṇu.** The ocean of milk. A wheel you can turn carries twelve of the
  books; then the list of texts; then a verse for how you feel.
- **Black, Śiva.** The triśūla by moonlight. Its drum, struck by you or by the
  scroll, lets out the fourteen Māheśvara sūtras. Then dawn, and red again.

**`/texts`** is how a book gets from the list to the phone: five questions on five
palm leaves of a 3D book, all 307 books as spines on a wall, what the old editions
taught us, and the source of every text with how far it has been compared.

**`/story`** is one line, drawn down the page as you scroll. It is a voice, then a
leaf, a printed page, a phone, and the thread through the dates so far.

**`/legal`** says the privacy policy, terms and licences in a few plain sentences in
three languages. `/privacy`, `/terms` and `/licences` hold the full texts, in
English. The App Store listing points to `/privacy#app`, so that section has to stay.

Every page is there three times: English at `/`, Hindi under `/hi`, Tamil under
`/ta`, each with its own title, description and sharing picture. An address without
a language follows the reader's saved choice, else their browser; one with a
language is kept.

The earlier courses, map, stories and Śruta pages were taken down in December
2026; their old URLs redirect (see `next.config.mjs`). The course writing is still
in `content/` and in git history.

---

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript, fully static
- **three.js** for the live scene, loaded after the words are on the page
- **Blender** for the models
- Hand-written CSS: `app/globals.css` for the first page, `app/pages.css` for the menu, footer and inner pages
- Fonts in `public/fonts`: Tiro Devanagari, Tiro Tamil and Anek, cut down to the words the site shows. After changing Hindi, Tamil or Sanskrit wording run `node art/letters/make.mjs`

```
app/(en), app/hi, app/ta         the pages in each language; the Hindi and Tamil ones borrow the English files
components/Shell.tsx             the page around every page, and the script that runs before the first paint
lib/meta.ts, lib/paths.ts        titles, descriptions and addresses in three languages
lib/word.json                    the outline of the golden word, shown until the 3D arrives (art/glyphs/outline.mjs)
public/share/                    the picture a shared link shows, one a language, with the launch date drawn in
components/
  Header, Footer, SkipLink      the footer also holds the text-size control
  LangProvider.tsx              English / हिन्दी / தமிழ், remembered; follows the browser at first
  Notify.tsx                    launch-day sign-up (a ready-written email until an endpoint is set)
  journey/Journey.tsx           every section of the page
  journey/SendVerse.tsx, card.ts  a verse as a picture to send, drawn in the browser
  journey/tour.ts               the pages the phone turns through
  journey/sutras.ts             the fourteen Māheśvara sūtras
  journey/engine/index.ts       the director: scroll to story time, camera, the three worlds
  journey/engine/*.ts           one file per thing: word, lotus, wheel, trident, garland, light, backdrop
  texts/                        the texts page; pothi.ts is the 3D leaf book, leaf.ts draws a leaf
  story/                        the story page; thread.ts lays out the line that is drawn
  legal/                        the legal hub, its tabs and the short versions
  Alpana.tsx                    the rice-paste drawing in the footer
lib/copy.ts                     every word on the first page, in all three languages
lib/pages.ts                    every word on the inner pages, in all three languages
lib/shelf.json                  the 307 books: names, state, how far compared (made by art/catalogue)
public/data/texts-*.json        their longer notes, one file a language (made by art/catalogue)
lib/site.ts                     launch date, contact, waitlist endpoint
art/blender/live.py             builds, bakes and exports the models
art/blender/word.py             the word in gold leaf, traced once for each lamp
public/word/*.webp              those pictures, in two sizes; the page mixes them
art/blender/akm.py              the compact model format
public/models/*.akm             the models
public/app/                     the app's screens, shown on the phone
```

### How the scroll drives the scene

The page has 16 beats, `data-beat` sections numbered 0 to 15. The scroll position
becomes a story time `T`: 7 is the wheel, 7.5 is halfway to the list. Everything
in the scene is a function of `T`, so it plays backwards as well as forwards.

- `data-hold`: the section is pinned and holds `T` while it is
- `data-lead`: the beat is reached at the section's start; the rest is the road to the next
- `data-fade`: the text fades with distance from its beat, or over the four times given

On a phone the object sits above the words, and the scene sinks into the page's
colour where the words begin, however long they are in that language.

## Updating the list of books

The list, counts and source notes come from the app's own library files, so the site
never says more than the app does. After texts are added to the app:

```bash
bash art/catalogue/export.sh && python3 -I art/catalogue/split.py
```

The counts on `/texts` and in the footer follow. The numbers inside sentences on the
first page (`lib/copy.ts`) and the facts in `lib/pages.ts` are written by hand: check them.

## Rebuilding the models

Blender 5.x on a Mac with Apple silicon. About twenty seconds for the trident.

```bash
blender -b --python-exit-code 1 -P art/blender/live.py -- --only trisula --ao 48 --out public/models --preview art/out/live
```

Leave out `--only` to build all of them. The trident follows real ones: above all
[Cleveland Museum of Art 1969.117](https://www.clevelandart.org/art/1969.117) (CC0).

## Built to be read by everyone

- Every string in English, Hindi and Tamil; one script per language, as in the app
- The words are ordinary HTML, there before the scene loads. Without WebGL, or
  with `?flat` in the address, the same page works with no 3D
- No faked bold or italic in Devanagari or Tamil (`font-synthesis`)
- Full keyboard navigation, skip link, semantic landmarks
- `prefers-reduced-motion`: objects stand still and nothing sways or drifts
- On a slower device the scene gives up sharpness before smoothness

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Deploy to Vercel

Push to GitHub, then import the repo at [vercel.com/new](https://vercel.com/new). Vercel detects Next.js — no configuration, no environment variables. Or:

```bash
npx vercel        # preview
npx vercel --prod # production
```

---

## The standard

1. Every quotation is cited — text, chapter, verse. If we cannot cite it, we do not quote it.
2. Sanskrit gets three lines: Devanagari, IAST, translation.
3. Paradoxes stay unresolved when the tradition leaves them unresolved.
4. Where scholars disagree, you are told they disagree and who is on which side.
5. No false science. The Vedas do not contain quantum mechanics. The epics do not describe aircraft. We say so plainly — and we say just as plainly where measured effects are real.

*ॐ*
