import Journey from "@/components/journey/Journey";
import Footer from "@/components/Footer";
import { SHELF_IDS } from "@/lib/copy";
import { meta } from "@/lib/meta";
import shelf from "@/lib/shelf.json";

export const metadata = meta("en", "/");

/** How many verses each finished text has, from the app's own catalogue. */
const all = new Map(shelf.flatMap((g) => g.works.map((w) => [w.id, w] as const)));
const verses = Object.fromEntries(
  Object.values(SHELF_IDS).flat().map((id) => {
    const w = all.get(id);
    if (!w || w.s !== 2 || !("v" in w) || !w.v) throw new Error(`${id} is listed as finished, but the catalogue does not say so`);
    return [id, w.v as number];
  }),
);

export default function Home() {
  return (
    <>
      <Journey verses={verses} />
      <Footer />
    </>
  );
}
