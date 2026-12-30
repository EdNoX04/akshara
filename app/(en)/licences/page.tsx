import { metaLegal } from "@/lib/meta";
import L from "@/components/L";
import LegalShell from "@/components/legal/LegalShell";
import { SITE } from "@/lib/site";

const ABOUT = "Whose work Akshara stands on: the old editions, the volunteers of Wikisource, the typefaces and the software, each with its licence.";
export const metadata = metaLegal("en", "/licences", ABOUT);

const BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";
const wiki = (p: string) => `https://sa.wikisource.org/wiki/${p}`;

/** What we read each text against, from the source notes in the app. */
const READ: [string, string][] = [
  ["Rāmāyaṇa", "Nirnaya Sagar Press, Bombay, 1888. Parts of it typed by us from the page images."],
  ["Mahābhārata (in progress)", "The Kumbakonam edition of T. R. Krishnacharya and T. R. Vyasacharya, Nirnaya Sagar Press, Bombay, 1906 to 1910."],
  ["Devī Māhātmya (in progress)", "Two Nirnaya Sagar Press editions, Bombay, 1894 and 1913."],
  ["Gaṇapati Atharvaśīrṣa", "Īśādi 108 Upaniṣads, Nirnaya Sagar Press, 1925."],
  ["Mukundamālā", "Kāvyamālā, part 1, Nirnaya Sagar Press, Bombay, the 1929 printing."],
  ["Rāmarakṣā and Śivamahimna", "Bṛhatstotraratnākara, Nirnaya Sagar Press, 1904."],
  ["Pratyabhijñāhṛdaya", "Kashmir Series of Texts and Studies, no. 3, 1911."],
  ["Spanda Kārikā", "Kashmir Series of Texts and Studies, no. 6, Srinagar, about 1912."],
  ["Vedāṅga Jyotiṣa", "Sudhākara Dvivedī, Medical Hall Press, Benares, 1908."],
];

export default function Licences() {
  return (
    <LegalShell which="licences" updated={SITE.lastUpdated}>
      <h1>Licences and thanks</h1>
      <p className="lead">
        Very little here was made from nothing. This page says whose work we
        used, on what terms, and what we changed.
      </p>

      <h2>Sanskrit Wikisource</h2>
      <p>
        Ten of our texts begin with typing by the contributors of{" "}
        <a href="https://sa.wikisource.org" rel="noopener">Sanskrit Wikisource</a>,
        shared under{" "}
        <a href={BY_SA} rel="noopener license">Creative Commons Attribution-ShareAlike 4.0</a>:
        the <a href={wiki("रामायणम्")} rel="noopener">Rāmāyaṇa</a>, the Mahābhārata, the{" "}
        <a href={wiki("मार्कण्डेयपुराणम्")} rel="noopener">Devī Māhātmya</a>, the Gaṇapati
        Atharvaśīrṣa, the Mukundamālā, the Rāmarakṣā, the Śivamahimna Stotra, the
        Pratyabhijñāhṛdaya, the <a href={wiki("स्पन्दकारिका")} rel="noopener">Spanda Kārikā</a>{" "}
        and the Vedāṅga Jyotiṣa.
      </p>
      <p>
        We compared them with printed books, corrected typing errors and tidied
        spaces and verse marks. The corrected Sanskrit stays under the same
        licence: you can take each of these texts out of the app as a plain file,
        from its credits page, and use it on those terms. The Mahābhārata typing is
        also in the SARIT collection, which names Prof. Shrinivasa Varakhedi and
        his colleagues as its makers.
      </p>

      <h2>The Rāmcaritmānas</h2>
      <p>
        The Awadhi text comes from the Ramcharitmanas project at IIT Kanpur,
        through two open copies:{" "}
        <a href="https://github.com/WirelessAlien/Ramcharitmanas" rel="noopener">WirelessAlien/Ramcharitmanas</a>{" "}
        (the Unlicense) and{" "}
        <a href="https://github.com/bhavykhatri/DharmicData" rel="noopener">DharmicData</a>{" "}
        (<a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener license">Open Database License 1.0</a>).
        The missing closing lines of three books, and many corrections, come from
        the 1925 Belvedere Press edition on Hindi Wikisource (CC BY-SA 4.0). This
        text too can be taken out of the app as a file.
      </p>

      <h2>The printed books we read against</h2>
      <p>
        All of these are old editions, read as scanned page images, many of them
        from the Internet Archive.
      </p>
      <dl className="ledger">
        {READ.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
        <div><dt>Gaṅgā Laharī</dt><dd>Nirnaya Sagar Press, 1898, typed from the page images.</dd></div>
      </dl>

      <h2>The trident</h2>
      <p>
        The objects on the first page were modelled for this site. The trident
        follows a Chola bronze of about 1050 from Tamil Nadu,{" "}
        <a href="https://www.clevelandart.org/art/1969.117" rel="noopener">
          Trident with Shiva as Half-Woman (Ardhanarishvara)
        </a>
        , Cleveland Museum of Art 1969.117. The museum has placed its photograph in
        the public domain (CC0).
      </p>

      <h2>Letters</h2>
      <p>
        The scriptures are set in Tiro Devanagari Sanskrit, Tiro Devanagari Hindi
        and Tiro Tamil, by the Indigo Project Authors, and the rest in the Anek
        family, by the Anek Project Authors. The large golden letters on the first
        page are drawn from Tiro too. All of them are under the{" "}
        <a href="https://openfontlicense.org" rel="noopener license">SIL Open Font License</a>.
        We cut the files down to the letters this site uses, so that they load
        faster on a phone.
      </p>

      <h2>Software</h2>
      <p>
        This site is built with Next.js, React and three.js, all under the MIT
        License. The models were made in Blender.
      </p>

      <h2>What is ours</h2>
      <p>
        The translations, the notes, the arrangement and the design are{" "}
        &copy; {SITE.copyrightYear} {SITE.name}. How they may be used is on the{" "}
        <L href="/terms">terms page</L>.
      </p>
    </LegalShell>
  );
}
