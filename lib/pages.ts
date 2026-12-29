/*
 * The words of the inner pages: The texts, Our story, Legal. Hindi and Tamil
 * are drafts until a native reader has been through them.
 *
 * Every fact here comes from the app's own records: the catalogue
 * (data/catalogue.json), the source notes under each text, and the log of the
 * text work (akshara-ios/Config/TextPipeline/STATUS.md). {all}, {done} and the
 * other names in braces are filled in from lib/shelf.json, so they can't go stale.
 */

import type { Locale } from "./copy";
import shelfData from "./shelf.json";

type L3 = Record<Locale, string>;
export type ShelfWork = { id: string; n: [string, string, string]; s: 0 | 1 | 2; c?: 0 | 1 | 2; v?: number; /** in English only, so far */ e?: 1 };
export type ShelfGroup = { id: string; sa: string; iast: string; title: L3; works: ShelfWork[] };
export const SHELF = shelfData as unknown as ShelfGroup[];
export const NAME_AT: Record<Locale, 0 | 1 | 2> = { en: 0, hi: 1, ta: 2 };

const every = SHELF.flatMap((s) => s.works);
const done = every.filter((w) => w.s === 2);
export const COUNT = {
  all: every.length,
  done: done.length,
  doing: every.filter((w) => w.s === 1).length,
  shelves: SHELF.length,
  print: done.filter((w) => w.c === 2).length,
  copy: done.filter((w) => w.c === 1).length,
  none: done.filter((w) => !w.c).length,
};
export const fill = (s: string) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in COUNT ? String(COUNT[k as keyof typeof COUNT]) : m));

type Ask = { q: string; a: string; fact: string };
type Find = { n: string; title: string; body: string };
type Chapter = { h2: string; body: string[] };
type Day = { when: string; title: string; body: string };

export type Pages = {
  nav: { texts: string; story: string; legal: string; menu: string; close: string; pages: string };
  doors: { texts: string; story: string; legal: string };
  more: { texts: string; story: string };
  texts: {
    title: string; h1: [string, string]; sub: string; hint: string;
    asks: Ask[];
    next: { h2: string; body: string[] };
    wall: { h2: string; lead: string; done: string; doing: string; todo: string; of: string; pick: string; note: string; meaning: string; size: string; age: string; verses: string };
    finds: { h2: string; lead: string; items: Find[] };
    from: { h2: string; lead: string; find: string; none: string; marks: [string, string, string]; short: [string, string, string]; loading: string };
    gap: { h2: string; body: string; cta: string; subject: string; mail: string };
  };
  story: {
    title: string; h1: string; sub: string; gem: string; gemRef: string; gemNote: string;
    voice: Chapter & { sa: string; iast: string; en: string; ref: string; play: string; again: string; step: string };
    leaf: Chapter; press: Chapter; screen: Chapter; waiting: string;
    why: Chapter; name: Chapter & { parts: [string, string][] };
    who: Chapter & { steps: string[] };
    vows: { h2: string; items: [string, string][] };
    days: { h2: string; items: Day[] };
    end: { h2: string; body: string };
  };
  legal: {
    title: string; h1: string; lead: string; read: string; english: string;
    tabs: { home: string; privacy: string; terms: string; licences: string };
    privacy: string[]; terms: string[]; licences: string[];
    wrong: { h2: string; body: string; cta: string };
  };
};

const en: Pages = {
  nav: { texts: "The texts", story: "Our story", legal: "Legal", menu: "Menu", close: "Close", pages: "Pages" },
  doors: {
    texts: "{all} books on the list, {done} on the shelf, and how one becomes the other.",
    story: "From a voice to a leaf to a printed page to your phone.",
    legal: "Privacy, terms, and everyone we owe thanks to.",
  },
  more: { texts: "See how each text is chosen", story: "Read the whole story" },
  texts: {
    title: "How the texts are chosen",
    h1: ["{all} books on the list.", "{done} on the shelf."],
    sub: "Nobody holds one agreed list of Hindu scripture, so we had to write one down. Here is what is on it, how a book gets from the list to your phone, and which ones are not there yet.",
    hint: "Five questions stand between the two. Scroll, and the leaves will ask them.",
    asks: [
      {
        q: "Has it been handed down?",
        a: "A book goes on the list when people have recited it, copied it or sung it as scripture, or when it is one of the sciences that grew up around scripture. So the Vedas and the temple hymns are there, and so are grammar, medicine, and the songs saints made in the languages they spoke at home.",
        fact: "{all} works on {shelves} shelves. The list was first written down on 5 November 2026, and it is still being checked.",
      },
      {
        q: "Are we allowed to use it?",
        a: "The old words belong to everyone. Someone’s modern typing of them may not. We start from books old enough to be out of copyright, and from copies whose licence is open to all. If a cleaner copy says “not for commercial use”, we leave it alone. And we never copy a modern translation. Every one here is new.",
        fact: "Ten of our texts begin with the patient typing of volunteers at Sanskrit Wikisource.",
      },
      {
        q: "Does it match the book?",
        a: "Digital copies carry typing slips, and then the slips get copied. So the typed text goes beside pictures of an old printed page, and the two are read together, letter by letter.",
        fact: "In the Rāmcaritmānas this turned up 758 slips. Of the {done} finished texts, {print} have been read against a printed book and {copy} against another digital copy. {none} are still waiting for theirs.",
      },
      {
        q: "Is all of it there?",
        a: "No selections and no favourite verses. A text is called complete only when every verse has its meaning and its note. If we leave anything out, the source note says what, and why.",
        fact: "{doing} are in the app unfinished and marked that way: the Mahābhārata and the Devī Māhātmya.",
      },
      {
        q: "Can a newcomer follow it?",
        a: "Every verse gets a short note for someone meeting it for the first time: what is surprising, what is hard, what to look out for. AI writes them, and a second AI reads every line back against the original. Then it is written again in Hindi and in Tamil. No scholar has reviewed them yet.",
        fact: "In November we sampled six verses and found mistakes in three. Since then nothing goes in without a second reading.",
      },
    ],
    next: {
      h2: "Who goes next?",
      body: [
        "The great stories came first: the Rāmcaritmānas, then Vālmīki’s Rāmāyaṇa, then the Mahābhārata.",
        "After them the rule is simple. Shortest first. At the head of the queue is the Pāṇinīya Śikṣā, sixty verses on how to pronounce all the others. Near the far end is the Padma Purāṇa, with about 55,000.",
      ],
    },
    wall: {
      h2: "The whole list",
      lead: "Every book is one spine. Touch any of them to see what its name means.",
      done: "Finished", doing: "Being written", todo: "Waiting", of: "of", pick: "Touch a spine",
      note: "Sizes and dates are broad on purpose, and still being checked against reference works.",
      meaning: "The name", size: "Its size", age: "Its age", verses: "verses in the app",
    },
    finds: {
      h2: "What the old books taught us",
      lead: "Read enough of them closely and they start to talk about themselves.",
      items: [
        { n: "700", title: "Counting “the king said”", body: "The Devī Māhātmya is also called the Seven Hundred. It only reaches that number because the old count gives even “the king said” a verse of its own." },
        { n: "72", title: "Seventy verses, more or less", body: "The Sāṃkhya Kārikā promises seventy verses in its title. Most copies have seventy-two." },
        { n: "3", title: "The missing endings", body: "The open copy of the Rāmcaritmānas we began with had lost the closing lines of three of its seven books. An edition of 1925 from Prayag still had them." },
        { n: "54", title: "Verse 44, printed as 54", body: "The 1898 Bombay edition of the Gaṅgā Laharī misnumbers one verse by ten. We put the number right, and the source note says so." },
        { n: "13", title: "The page nobody scanned", body: "Verses 11 to 13 of the Vedāṅga Jyotiṣa rest on one copy alone. That page is missing from both scans of the 1908 book." },
        { n: "1888", title: "A whole book, typed again", body: "The last book of our Rāmāyaṇa, and more than half of its second, were typed out afresh from pictures of an 1888 Bombay printing." },
      ],
    },
    from: {
      h2: "Where each text comes from",
      lead: "The same notes stand under the texts in the app.",
      find: "Find a text", none: "Nothing by that name here.",
      marks: ["Not yet compared with an outside copy", "Compared with another digital copy", "Read against an old printed book"],
      short: ["To be compared", "Digital copy", "Printed book"],
      loading: "Opening the note…",
    },
    gap: {
      h2: "What have we missed?",
      body: "The list has gaps, and the people most likely to see them are the ones who grew up with the book. If yours is not here, tell us its name.",
      cta: "Name a book", subject: "A book missing from Akshara’s list", mail: "The book:\n\nIts language:\n\nWhere you know it from:\n",
    },
  },
  story: {
    title: "Our story",
    h1: "One line, passed along for three thousand years.",
    sub: "This is how it reached you, and what we are trying to do with it.",
    gem: "All this is strung on me, like pearls on a thread.",
    gemRef: "Bhagavad Gītā 7.7",
    gemNote: "You see the pearls. You do not see the thread, and without it there is only a heap. The Sanskrit for thread is sūtra.",
    voice: {
      h2: "First it was a voice.",
      sa: "अग्निमीळे पुरोहितं यज्ञस्य देवमृत्विजम्", iast: "agnim īḷe purohitaṃ yajñasya devam ṛtvijam",
      en: "I praise Agni, the priest set in front, the god of the rite, who serves at its proper times.",
      ref: "Ṛgveda 1.1.1, its first line",
      body: [
        "The Ṛgveda was made somewhere around 1500 to 1200 BCE, and for many centuries it was not written down. Students learnt it by ear.",
        "Then they learnt it again with the words in pairs: first with second, second with third. If a word slipped, the pattern broke, and somebody noticed.",
      ],
      play: "Say it in pairs", again: "Once more", step: "This way of reciting is called krama, “step”.",
    },
    leaf: {
      h2: "Then it was a leaf.",
      body: ["Palm leaves were dried and polished, the letters were scratched in with an iron point, and lamp black was rubbed into the cuts. Heat and insects get to a leaf in the end. So the old books are here because someone, again and again, sat down and copied one out."],
    },
    press: {
      h2: "Then it was a page.",
      body: ["From the 1800s on, presses in Bombay, Benares, Prayag and Srinagar set the old books in type. Those editions are out of copyright now. The ones we read against were printed between 1888 and 1929."],
    },
    screen: {
      h2: "Now it is on your phone.",
      body: ["Volunteers typed many of those pages out and gave them away. We start from their work, compare it with the old books, and add what a first-time reader is missing: someone beside them, saying what the line means."],
    },
    waiting: "The Ṛgveda itself is on our list and not yet on the shelf. It has 10,600 verses, and it is waiting its turn.",
    why: {
      h2: "Why we are making it",
      body: [
        "Most of us meet these books in pieces. A line on a wedding card. A verse at a funeral. Half of Gītā 2.47 on an office wall, with the other half left off.",
        "Akshara puts the pieces back where they came from, and explains them to someone nobody ever taught.",
      ],
    },
    name: {
      h2: "Why it is called Akshara",
      body: ["It is the ordinary word for a letter of the alphabet. In the Gītā it is also a name for Brahman, the thing that does not wear out. We liked that one word covers both."],
      parts: [["a", "not"], ["kṣara", "melting away"], ["akṣara", "a letter; what does not perish"]],
    },
    who: {
      h2: "Who writes the notes",
      body: ["A machine does the first writing. We would rather say so here than have you find out later."],
      steps: [
        "One AI writes the translation and the note from the original, not from anybody’s modern version.",
        "A second one, which did not write them, reads every line back against the original and lists what it changed. In ten chapters of the Rāmāyaṇa’s last book, that was 55 passages out of 139.",
        "Where the letters themselves are in doubt, an old printed book settles it.",
        "No scholar has reviewed the result yet. When one has, we will say who.",
      ],
    },
    vows: {
      h2: "What you can hold us to",
      items: [
        ["We do not soften the hard verses.", "Where a line is unfair to a caste or to women, we translate what it says, and the note names it."],
        ["We do not pick a winner in silence.", "Where schools disagree, the note says who reads it which way."],
        ["We do not frighten you with a verse.", "No curses, no “do this or else”."],
        ["We do not follow you around.", "No ads, no tracking, no account."],
        ["When we are wrong, we fix it.", "Every verse has a number. Send it to us and we will look."],
      ],
    },
    days: {
      h2: "So far",
      items: [
        { when: "5 November 2026", title: "The list", body: "Every book we could name, on one page. Nineteen of them written." },
        { when: "7 November", title: "The rule", body: "Six verses sampled, three with mistakes. From that day nothing goes in without a second reading." },
        { when: "15 December", title: "The Rāmcaritmānas", body: "All seven books, in three languages." },
        { when: "23 December", title: "758 slips", body: "Its text read against an edition of 1925, and put right." },
        { when: "27 December", title: "{done} finished texts", body: "The newest is the Rāmāyaṇa: all seven books, 23,470 verses, in English so far." },
        { when: "February 2027", title: "The App Store", body: "The thread reaches you." },
      ],
    },
    end: { h2: "The next part has you in it.", body: "One email on the day it opens." },
  },
  legal: {
    title: "Legal",
    h1: "The legal part, in plain words.",
    lead: "Three pages, and what each one says, short enough to read standing up.",
    read: "Read it in full", english: "",
    tabs: { home: "In short", privacy: "Privacy policy", terms: "Terms", licences: "Licences and thanks" },
    privacy: [
      "The app has no account, no ads and no tracking. What you read stays on your phone.",
      "This site remembers your language and text size in your own browser, and nothing else.",
      "If you write to us for the launch email, we use your address once, for that.",
    ],
    terms: [
      "Read anything here, and quote it if you say where it is from.",
      "The old texts belong to everyone. The translations, notes and design are ours, so please do not republish them whole.",
      "Akshara does not speak for any tradition, and it does not replace a teacher, a doctor or a lawyer.",
    ],
    licences: [
      "The volunteers of Wikisource, the libraries that scanned the old books, and the people who drew the letters you are reading.",
      "What we took from each, under which licence, and what we changed.",
    ],
    wrong: { h2: "Found something wrong?", body: "A verse, a claim, or something that belongs to you. Write to us, with the verse number if there is one, and we will look.", cta: "Write to us" },
  },
};

const hi: Pages = {
  nav: { texts: "ग्रन्थ", story: "हमारी कहानी", legal: "नियम और निजता", menu: "सूची", close: "बन्द करें", pages: "पृष्ठ" },
  doors: {
    texts: "सूची में {all} ग्रन्थ, शेल्फ़ पर {done}, और एक से दूसरे तक का रास्ता।",
    story: "स्वर से पत्ते तक, पत्ते से छपे पन्ने तक, और वहाँ से आपके फ़ोन तक।",
    legal: "निजता, शर्तें, और वे सब जिनके हम आभारी हैं।",
  },
  more: { texts: "देखिए, ग्रन्थ कैसे चुने जाते हैं", story: "पूरी कहानी पढ़िए" },
  texts: {
    title: "ग्रन्थ कैसे चुने जाते हैं",
    h1: ["सूची में {all} ग्रन्थ।", "शेल्फ़ पर {done}।"],
    sub: "हिन्दू धर्मग्रन्थों की कोई एक सर्वमान्य सूची नहीं है, इसलिए हमें एक सूची बनानी पड़ी। यहाँ देखिए कि उसमें क्या है, कोई ग्रन्थ सूची से आपके फ़ोन तक कैसे पहुँचता है, और कौन-से अभी नहीं पहुँचे।",
    hint: "दोनों के बीच पाँच प्रश्न हैं। नीचे चलिए, पत्ते उन्हें पूछेंगे।",
    asks: [
      {
        q: "क्या यह परम्परा से चला आया है?",
        a: "सूची में वही ग्रन्थ आता है जिसे लोगों ने धर्मग्रन्थ मानकर जपा, लिखा या गाया हो, या जो उनके साथ पनपी विद्याओं में से हो। इसलिए वेद और मन्दिरों के स्तोत्र यहाँ हैं, और व्याकरण, आयुर्वेद और सन्तों के वे पद भी जो उन्होंने अपनी घर की बोली में रचे।",
        fact: "{shelves} शेल्फ़ों पर {all} ग्रन्थ। यह सूची पहली बार 5 नवम्बर 2026 को लिखी गई, और अभी भी जाँची जा रही है।",
      },
      {
        q: "क्या हमें इसे लेने का अधिकार है?",
        a: "प्राचीन शब्द सबके हैं। पर किसी का आज का टंकण सबका हो, यह ज़रूरी नहीं। हम उन पुस्तकों से आरम्भ करते हैं जिनका कॉपीराइट बीत चुका है, और उन प्रतियों से जिनका लाइसेंस सबके लिए खुला है। किसी साफ़ प्रति पर “व्यावसायिक उपयोग के लिए नहीं” लिखा हो, तो हम उसे नहीं लेते। और किसी आधुनिक अनुवाद की नक़ल हम कभी नहीं करते। यहाँ हर अनुवाद नया है।",
        fact: "हमारे दस ग्रन्थ संस्कृत विकिस्रोत के स्वयंसेवकों के धैर्य भरे टंकण से आरम्भ होते हैं।",
      },
      {
        q: "क्या यह पुस्तक से मिलता है?",
        a: "डिजिटल प्रतियों में टंकण की भूलें होती हैं, और फिर वही भूलें आगे उतरती जाती हैं। इसलिए टंकित पाठ को पुराने छपे पन्ने के चित्र के साथ रखकर अक्षर-अक्षर मिलाया जाता है।",
        fact: "रामचरितमानस में ऐसी 758 भूलें मिलीं। {done} पूरे ग्रन्थों में से {print} छपी पुस्तक से मिलाए गए हैं और {copy} किसी दूसरी डिजिटल प्रति से। {none} का मिलान अभी बाक़ी है।",
      },
      {
        q: "क्या यह पूरा है?",
        a: "न चुनिन्दा अंश, न मनपसन्द श्लोक। ग्रन्थ को पूरा तभी कहा जाता है जब हर श्लोक का अर्थ और टिप्पणी हो। अगर कुछ छोड़ा गया है, तो स्रोत की टिप्पणी बताती है कि क्या और क्यों।",
        fact: "{doing} ग्रन्थ ऐप में अधूरे हैं और उन पर यही लिखा है: महाभारत और देवी माहात्म्य।",
      },
      {
        q: "क्या नया पाठक इसे समझ पाएगा?",
        a: "हर श्लोक के साथ एक छोटी टिप्पणी है, उसके लिए जो उसे पहली बार पढ़ रहा है: क्या चौंकाता है, क्या कठिन है, किस पर ध्यान दें। इन्हें AI लिखता है, और एक दूसरा AI हर पंक्ति को मूल से मिलाकर पढ़ता है। फिर वही बात हिन्दी और तमिल में नए सिरे से लिखी जाती है। अभी किसी विद्वान् ने इनकी समीक्षा नहीं की है।",
        fact: "नवम्बर में हमने छह श्लोक जाँचे और तीन में भूल मिली। तब से दूसरी बार पढ़े बिना कुछ भी नहीं जुड़ता।",
      },
    ],
    next: {
      h2: "अब किसकी बारी है?",
      body: [
        "पहले महागाथाएँ आईं: रामचरितमानस, फिर वाल्मीकि रामायण, फिर महाभारत।",
        "उनके बाद नियम सीधा है: जो सबसे छोटा, वह पहले। पंक्ति में सबसे आगे पाणिनीय शिक्षा है, साठ श्लोक, जो बाक़ी सबका उच्चारण सिखाते हैं। दूसरे छोर के पास पद्मपुराण है, जिसमें लगभग 55,000 श्लोक हैं।",
      ],
    },
    wall: {
      h2: "पूरी सूची",
      lead: "हर ग्रन्थ एक पुट्ठा है। किसी को भी छूकर देखिए कि उसके नाम का अर्थ क्या है।",
      done: "पूरा", doing: "लिखा जा रहा है", todo: "प्रतीक्षा में", of: "में से", pick: "कोई पुट्ठा छुइए",
      note: "आकार और काल जानबूझकर मोटे तौर पर दिए गए हैं, और सन्दर्भ-ग्रन्थों से इनका मिलान अभी चल रहा है।",
      meaning: "नाम का अर्थ", size: "आकार", age: "काल", verses: "श्लोक ऐप में",
    },
    finds: {
      h2: "पुरानी पुस्तकों ने हमें क्या सिखाया",
      lead: "उन्हें ध्यान से पढ़ते रहिए, तो वे अपने बारे में भी बताने लगती हैं।",
      items: [
        { n: "700", title: "‘राजा बोले’ की भी गिनती", body: "देवी माहात्म्य को सप्तशती भी कहते हैं, यानी सात सौ। यह संख्या इसलिए पूरी होती है कि पुरानी गिनती में ‘राजा बोले’ भी एक मन्त्र है।" },
        { n: "72", title: "सत्तर श्लोक, लगभग", body: "सांख्यकारिका अपने नाम में सत्तर श्लोकों का वचन देती है। अधिकतर प्रतियों में बहत्तर हैं।" },
        { n: "3", title: "खोए हुए अन्त", body: "रामचरितमानस की जिस खुली प्रति से हमने आरम्भ किया, उसमें सात में से तीन काण्डों की अन्तिम पंक्तियाँ नहीं थीं। प्रयाग के 1925 के एक संस्करण में वे मिल गईं।" },
        { n: "54", title: "श्लोक 44, जो 54 छप गया", body: "गङ्गा लहरी के 1898 के बम्बई संस्करण में एक श्लोक की संख्या दस आगे छप गई है। हमने संख्या ठीक कर दी, और स्रोत की टिप्पणी में यह लिखा है।" },
        { n: "13", title: "वह पन्ना जो स्कैन नहीं हुआ", body: "वेदाङ्ग ज्योतिष के श्लोक 11 से 13 एक ही प्रति पर टिके हैं। 1908 की पुस्तक के दोनों स्कैनों में वह पन्ना नहीं है।" },
        { n: "1888", title: "पूरा काण्ड, फिर से टंकित", body: "हमारी रामायण का अन्तिम काण्ड, और दूसरे काण्ड का आधे से अधिक भाग, 1888 में बम्बई में छपी पुस्तक के चित्रों से नए सिरे से टंकित किया गया।" },
      ],
    },
    from: {
      h2: "हर ग्रन्थ का पाठ कहाँ से आया",
      lead: "यही टिप्पणियाँ ऐप में ग्रन्थों के नीचे भी हैं।",
      find: "ग्रन्थ खोजिए", none: "इस नाम का कुछ यहाँ नहीं है।",
      marks: ["किसी बाहरी प्रति से मिलान अभी बाक़ी", "दूसरी डिजिटल प्रति से मिलाया गया", "पुरानी छपी पुस्तक से मिलाकर पढ़ा गया"],
      short: ["मिलान बाक़ी", "डिजिटल प्रति", "छपी पुस्तक"],
      loading: "टिप्पणी खुल रही है…",
    },
    gap: {
      h2: "हमसे क्या छूट गया?",
      body: "सूची में कमियाँ हैं, और उन्हें सबसे पहले वही देखेगा जो उस ग्रन्थ के साथ बड़ा हुआ हो। आपका ग्रन्थ यहाँ नहीं है, तो हमें उसका नाम बताइए।",
      cta: "ग्रन्थ का नाम बताइए", subject: "अक्षर की सूची में छूटा हुआ ग्रन्थ", mail: "ग्रन्थ:\n\nभाषा:\n\nआप इसे कहाँ से जानते हैं:\n",
    },
  },
  story: {
    title: "हमारी कहानी",
    h1: "एक पंक्ति, जो तीन हज़ार वर्षों से हाथोंहाथ चली आ रही है।",
    sub: "वह आप तक कैसे पहुँची, और हम उसके साथ क्या करना चाहते हैं।",
    gem: "यह सब मुझमें पिरोया हुआ है, जैसे धागे में मोती।",
    gemRef: "भगवद्गीता 7.7",
    gemNote: "आप मोती देखते हैं। धागा नहीं दिखता, और उसके बिना केवल एक ढेर है। धागे को संस्कृत में सूत्र कहते हैं।",
    voice: {
      h2: "पहले वह एक स्वर थी।",
      sa: "अग्निमीळे पुरोहितं यज्ञस्य देवमृत्विजम्", iast: "",
      en: "मैं अग्नि की स्तुति करता हूँ, जो आगे रखे गए पुरोहित हैं, यज्ञ के देव हैं, और ठीक समय पर यजन करते हैं।",
      ref: "ऋग्वेद 1.1.1, उसकी पहली पंक्ति",
      body: [
        "ऋग्वेद लगभग 1500 से 1200 ईसा पूर्व के बीच रचा गया, और अनेक शताब्दियों तक लिखा नहीं गया। शिष्य उसे सुनकर सीखते थे।",
        "फिर वे उसे जोड़ों में दोबारा सीखते: पहला शब्द दूसरे के साथ, दूसरा तीसरे के साथ। कोई शब्द इधर-उधर होता, तो क्रम टूट जाता और किसी के कान में खटक जाता।",
      ],
      play: "जोड़ों में बोलिए", again: "एक बार और", step: "पाठ की इस रीति को क्रम कहते हैं।",
    },
    leaf: {
      h2: "फिर वह एक पत्ता बनी।",
      body: ["ताड़ के पत्ते सुखाकर घोटे जाते, लोहे की नोक से उन पर अक्षर खोदे जाते, और खाँचों में काजल मला जाता। गर्मी और कीड़े अन्त में पत्ते तक पहुँच ही जाते हैं। इसलिए पुराने ग्रन्थ आज इसीलिए हैं कि कोई न कोई, बार-बार, बैठकर उनकी नक़ल उतारता रहा।"],
    },
    press: {
      h2: "फिर वह एक पन्ना बनी।",
      body: ["उन्नीसवीं सदी से बम्बई, काशी, प्रयाग और श्रीनगर के छापेख़ानों ने पुराने ग्रन्थों को टाइप में ढाला। उन संस्करणों का कॉपीराइट अब बीत चुका है। हम जिनसे मिलान करते हैं, वे 1888 और 1929 के बीच छपे थे।"],
    },
    screen: {
      h2: "अब वह आपके फ़ोन पर है।",
      body: ["स्वयंसेवकों ने उनमें से बहुत से पन्ने टंकित किए और सबको दे दिए। हम उनके काम से आरम्भ करते हैं, उसे पुरानी पुस्तकों से मिलाते हैं, और वह जोड़ते हैं जो पहली बार पढ़ने वाले के पास नहीं होता: कोई साथ बैठकर बताए कि इस पंक्ति का अर्थ क्या है।"],
    },
    waiting: "स्वयं ऋग्वेद हमारी सूची में है, पर अभी शेल्फ़ पर नहीं। उसमें 10,600 मन्त्र हैं, और वह अपनी बारी की प्रतीक्षा में है।",
    why: {
      h2: "हम इसे क्यों बना रहे हैं",
      body: [
        "हममें से अधिकतर इन ग्रन्थों से टुकड़ों में मिलते हैं। विवाह के कार्ड पर एक पंक्ति। शोकसभा में एक श्लोक। दफ़्तर की दीवार पर गीता 2.47 का आधा भाग, बाक़ी आधा छूटा हुआ।",
        "अक्षर उन टुकड़ों को वहीं लौटाता है जहाँ से वे आए, और उन्हें उसके लिए समझाता है जिसे किसी ने कभी सिखाया नहीं।",
      ],
    },
    name: {
      h2: "इसका नाम अक्षर क्यों है",
      body: ["वर्णमाला के हर वर्ण को हम अक्षर कहते हैं। गीता में यही शब्द ब्रह्म के लिए भी आया है, जो कभी क्षीण नहीं होता। एक ही शब्द में दोनों अर्थ हैं, यही हमें अच्छा लगा।"],
      parts: [["अ", "नहीं"], ["क्षर", "जो घुल जाए"], ["अक्षर", "वर्ण; और वह जिसका क्षय नहीं"]],
    },
    who: {
      h2: "टिप्पणियाँ कौन लिखता है",
      body: ["पहला मसौदा मशीन लिखती है। आपको बाद में पता चले, इससे अच्छा है कि हम यहीं कह दें।"],
      steps: [
        "एक AI मूल पाठ से अनुवाद और टिप्पणी लिखता है, किसी के आधुनिक अनुवाद से नहीं।",
        "दूसरा AI, जिसने उन्हें नहीं लिखा, हर पंक्ति को मूल से मिलाता है और जो बदला उसकी सूची बनाता है। रामायण के अन्तिम काण्ड के दस सर्गों में ऐसे 139 में से 55 अंश बदले।",
        "जहाँ अक्षरों पर ही सन्देह हो, वहाँ पुरानी छपी पुस्तक निर्णय करती है।",
        "अभी किसी विद्वान् ने इनकी समीक्षा नहीं की है। जब होगी, हम उनका नाम बताएँगे।",
      ],
    },
    vows: {
      h2: "जिन बातों पर आप हमें परख सकते हैं",
      items: [
        ["हम कठिन श्लोकों को नरम नहीं करते।", "जहाँ कोई पंक्ति किसी जाति या स्त्रियों के प्रति अन्यायपूर्ण है, वहाँ हम वही अनुवाद करते हैं जो लिखा है, और टिप्पणी में यह कहते हैं।"],
        ["हम चुपचाप किसी एक का पक्ष नहीं लेते।", "जहाँ मत अलग हैं, टिप्पणी बताती है कि कौन कैसे पढ़ता है।"],
        ["हम श्लोक से डराते नहीं।", "न शाप, न “ऐसा करो नहीं तो”।"],
        ["हम आपका पीछा नहीं करते।", "न विज्ञापन, न ट्रैकिंग, न खाता।"],
        ["भूल हमारी हो, तो हम सुधारते हैं।", "हर श्लोक की संख्या है। वह हमें भेजिए, हम देखेंगे।"],
      ],
    },
    days: {
      h2: "अब तक",
      items: [
        { when: "5 नवम्बर 2026", title: "सूची", body: "जितने ग्रन्थों के नाम हम गिना सके, सब एक पन्ने पर। उनमें से उन्नीस लिखे जा चुके थे।" },
        { when: "7 नवम्बर", title: "नियम", body: "छह श्लोक जाँचे, तीन में भूल मिली। उस दिन से दूसरी बार पढ़े बिना कुछ नहीं जुड़ता।" },
        { when: "15 दिसम्बर", title: "रामचरितमानस", body: "सातों काण्ड, तीनों भाषाओं में।" },
        { when: "23 दिसम्बर", title: "758 भूलें", body: "उसका पाठ 1925 के संस्करण से मिलाया गया और ठीक किया गया।" },
        { when: "27 दिसम्बर", title: "{done} पूरे ग्रन्थ", body: "सबसे नई रामायण: सातों काण्ड, 23,470 श्लोक, अभी केवल अंग्रेज़ी में।" },
        { when: "फ़रवरी 2027", title: "App Store", body: "धागा आप तक पहुँचता है।" },
      ],
    },
    end: { h2: "आगे की कहानी में आप हैं।", body: "जिस दिन यह खुलेगा, एक ईमेल।" },
  },
  legal: {
    title: "नियम और निजता",
    h1: "क़ानूनी बातें, सीधे शब्दों में।",
    lead: "तीन पृष्ठ, और हर एक क्या कहता है, इतना छोटा कि खड़े-खड़े पढ़ लीजिए।",
    read: "पूरा पढ़िए", english: "(अंग्रेज़ी में)",
    tabs: { home: "संक्षेप में", privacy: "निजता नीति", terms: "शर्तें", licences: "लाइसेंस और आभार" },
    privacy: [
      "ऐप में न खाता है, न विज्ञापन, न ट्रैकिंग। आप जो पढ़ते हैं, वह आपके फ़ोन पर ही रहता है।",
      "यह साइट आपकी भाषा और अक्षरों का आकार आपके ही ब्राउज़र में याद रखती है, और कुछ नहीं।",
      "आप हमें सूचना वाले ईमेल के लिए लिखें, तो आपका पता हम एक ही बार, उसी काम में लाते हैं।",
    ],
    terms: [
      "यहाँ सब कुछ पढ़िए, और स्रोत बताकर उद्धृत कीजिए।",
      "प्राचीन ग्रन्थ सबके हैं। अनुवाद, टिप्पणियाँ और रूप हमारे हैं, इसलिए उन्हें पूरा का पूरा फिर से प्रकाशित न करें।",
      "अक्षर किसी सम्प्रदाय की ओर से नहीं बोलता, और वह गुरु, चिकित्सक या वकील की जगह नहीं लेता।",
    ],
    licences: [
      "विकिस्रोत के स्वयंसेवक, पुरानी पुस्तकों को स्कैन करने वाले पुस्तकालय, और वे लोग जिन्होंने ये अक्षर बनाए जो आप पढ़ रहे हैं।",
      "हमने किससे क्या लिया, किस लाइसेंस पर, और क्या बदला।",
    ],
    wrong: { h2: "कुछ ग़लत दिखा?", body: "कोई श्लोक, कोई दावा, या कुछ जो आपका है। हमें लिखिए, श्लोक की संख्या हो तो उसके साथ, और हम देखेंगे।", cta: "हमें लिखिए" },
  },
};

const ta: Pages = {
  nav: { texts: "நூல்கள்", story: "எங்கள் கதை", legal: "சட்டக் குறிப்புகள்", menu: "பட்டியல்", close: "மூடு", pages: "பக்கங்கள்" },
  doors: {
    texts: "பட்டியலில் {all} நூல்கள், அலமாரியில் {done}; ஒன்றிலிருந்து மற்றொன்றுக்கான வழி.",
    story: "குரலிலிருந்து ஓலைக்கு, ஓலையிலிருந்து அச்சுப் பக்கத்துக்கு, அங்கிருந்து உங்கள் தொலைபேசிக்கு.",
    legal: "தனியுரிமை, விதிமுறைகள், நாங்கள் நன்றி சொல்ல வேண்டிய அனைவரும்.",
  },
  more: { texts: "நூல்கள் எப்படித் தேர்வாகின்றன", story: "முழுக் கதையையும் படியுங்கள்" },
  texts: {
    title: "நூல்கள் எப்படித் தேர்வாகின்றன",
    h1: ["பட்டியலில் {all} நூல்கள்.", "அலமாரியில் {done}."],
    sub: "இந்து சமய நூல்களுக்கு எல்லோரும் ஏற்ற ஒரே பட்டியல் இல்லை. அதனால் நாங்களே ஒன்றை எழுத வேண்டியிருந்தது. அதில் என்ன இருக்கிறது, ஒரு நூல் பட்டியலிலிருந்து உங்கள் தொலைபேசிக்கு எப்படி வருகிறது, எவை இன்னும் வரவில்லை என்பதை இங்கே பாருங்கள்.",
    hint: "இரண்டுக்கும் நடுவே ஐந்து கேள்விகள். கீழே செல்லுங்கள், ஓலைகள் அவற்றைக் கேட்கும்.",
    asks: [
      {
        q: "இது வழிவழியாக வந்ததா?",
        a: "மக்கள் சமய நூலாகக் கருதி ஓதிய, படியெடுத்த, பாடிய நூல்கள் பட்டியலில் இடம்பெறுகின்றன; அவற்றோடு வளர்ந்த அறிவுத்துறை நூல்களும் உண்டு. அதனால் வேதங்களும் கோயில் துதிகளும் இருக்கின்றன; இலக்கணமும் மருத்துவமும், அடியார்கள் தம் வீட்டு மொழியில் பாடிய பாடல்களும் இருக்கின்றன.",
        fact: "{shelves} அலமாரிகளில் {all} நூல்கள். இப்பட்டியல் முதலில் 2026 நவம்பர் 5 அன்று எழுதப்பட்டது; இன்னும் சரிபார்க்கப்பட்டு வருகிறது.",
      },
      {
        q: "இதைப் பயன்படுத்த நமக்கு உரிமை உண்டா?",
        a: "பழைய சொற்கள் அனைவருக்கும் சொந்தம். இன்று ஒருவர் தட்டச்சு செய்த படி அப்படியல்லாமல் இருக்கலாம். பதிப்புரிமை முடிந்த பழைய புத்தகங்களிலிருந்தும், எல்லோருக்கும் திறந்த உரிமம் உள்ள படிகளிலிருந்தும் தொடங்குகிறோம். ‘வணிகப் பயன்பாட்டுக்கு அல்ல’ என்று எழுதியிருந்தால், அது எவ்வளவு நல்ல படியாக இருந்தாலும் விட்டுவிடுகிறோம். நவீன மொழிபெயர்ப்பு எதையும் நகலெடுப்பதில்லை. இங்குள்ள ஒவ்வொன்றும் புதிதாக எழுதியது.",
        fact: "எங்கள் நூல்களில் பத்து, சமஸ்கிருத விக்கிமூலத் தன்னார்வலர்களின் பொறுமையான தட்டச்சிலிருந்து தொடங்குகின்றன.",
      },
      {
        q: "இது புத்தகத்தோடு பொருந்துகிறதா?",
        a: "மின்படிகளில் தட்டச்சுப் பிழைகள் இருக்கும்; பிறகு அந்தப் பிழைகளும் நகலெடுக்கப்படும். அதனால் தட்டச்சு செய்த மூலத்தைப் பழைய அச்சுப் பக்கத்தின் படத்தோடு வைத்து, எழுத்து எழுத்தாக ஒப்பிட்டுப் படிக்கிறோம்.",
        fact: "ராமசரிதமானஸில் இப்படி 758 பிழைகள் கிடைத்தன. முழுமையான {done} நூல்களில் {print} அச்சுப் புத்தகத்தோடும், {copy} வேறொரு மின்படியோடும் ஒப்பிடப்பட்டுள்ளன. {none} இன்னும் காத்திருக்கின்றன.",
      },
      {
        q: "முழுவதும் இருக்கிறதா?",
        a: "தேர்ந்தெடுத்த பகுதிகள் இல்லை, பிடித்த சுலோகங்கள் மட்டும் இல்லை. ஒவ்வொரு சுலோகத்துக்கும் பொருளும் குறிப்பும் இருந்தால்தான் ஒரு நூல் முழுமை எனப்படும். ஏதேனும் விடப்பட்டிருந்தால், எது, ஏன் என்று மூலக் குறிப்பு சொல்லும்.",
        fact: "{doing} நூல்கள் செயலியில் முடியாமல் இருக்கின்றன; அப்படியே குறிக்கப்பட்டும் உள்ளன: மகாபாரதம், தேவி மாகாத்மியம்.",
      },
      {
        q: "புதிதாக வருபவருக்குப் புரியுமா?",
        a: "ஒவ்வொரு சுலோகத்துக்கும் ஒரு சிறு குறிப்பு உண்டு, அதை முதல்முறை படிப்பவருக்காக: எது வியப்பு, எது கடினம், எதைக் கவனிக்க வேண்டும். அவற்றை AI எழுதுகிறது; இரண்டாவது AI ஒவ்வொரு வரியையும் மூலத்தோடு ஒப்பிட்டுப் படிக்கிறது. பிறகு இந்தியிலும் தமிழிலும் புதிதாக எழுதப்படுகிறது. அறிஞர் யாரும் இன்னும் மதிப்பாய்வு செய்யவில்லை.",
        fact: "நவம்பரில் ஆறு சுலோகங்களைச் சோதித்தோம்; மூன்றில் பிழை இருந்தது. அன்றிலிருந்து இரண்டாம் முறை படிக்காமல் எதுவும் சேர்வதில்லை.",
      },
    ],
    next: {
      h2: "அடுத்தது யார்?",
      body: [
        "பெருங்கதைகள் முதலில் வந்தன: ராமசரிதமானஸ், பிறகு வால்மீகி ராமாயணம், பிறகு மகாபாரதம்.",
        "அவற்றுக்குப் பிறகு விதி எளியது: மிகச் சிறியது முதலில். வரிசையின் முன்னே பாணினீய சிக்ஷா நிற்கிறது; மற்ற எல்லாவற்றையும் எப்படி உச்சரிப்பது என்று சொல்லும் அறுபது சுலோகங்கள். மறுமுனைக்கு அருகில் பத்ம புராணம், சுமார் 55,000 சுலோகங்களோடு.",
      ],
    },
    wall: {
      h2: "முழுப் பட்டியல்",
      lead: "ஒவ்வொரு நூலும் ஒரு புத்தக முதுகு. எதையேனும் தொட்டு, அதன் பெயருக்கு என்ன பொருள் என்று பாருங்கள்.",
      done: "முடிந்தது", doing: "எழுதப்படுகிறது", todo: "காத்திருக்கிறது", of: "/", pick: "ஒரு நூலைத் தொடுங்கள்",
      note: "அளவுகளும் காலங்களும் வேண்டுமென்றே தோராயமாகத் தரப்பட்டுள்ளன; ஆதார நூல்களோடு இன்னும் சரிபார்க்கப்படுகின்றன.",
      meaning: "பெயரின் பொருள்", size: "அளவு", age: "காலம்", verses: "சுலோகங்கள் செயலியில்",
    },
    finds: {
      h2: "பழைய புத்தகங்கள் கற்றுத்தந்தவை",
      lead: "கூர்ந்து படித்துக்கொண்டே இருந்தால், அவை தம்மைப் பற்றியும் பேசத் தொடங்குகின்றன.",
      items: [
        { n: "700", title: "‘அரசன் சொன்னான்’ என்பதும் கணக்கில்", body: "தேவி மாகாத்மியத்துக்கு சப்தசதி, அதாவது எழுநூறு, என்றும் பெயர். பழைய கணக்கில் ‘அரசன் சொன்னான்’ என்பதற்கும் ஓர் எண் உண்டு; அதனால்தான் எழுநூறு வருகிறது." },
        { n: "72", title: "எழுபது சுலோகங்கள், ஏறக்குறைய", body: "சாங்கிய காரிகை தன் பெயரிலேயே எழுபது சுலோகங்களை வாக்களிக்கிறது. பெரும்பாலான படிகளில் எழுபத்திரண்டு இருக்கின்றன." },
        { n: "3", title: "காணாமல் போன முடிவுகள்", body: "நாங்கள் தொடங்கிய ராமசரிதமானஸ் மின்படியில், ஏழு காண்டங்களில் மூன்றின் இறுதி வரிகள் இல்லை. பிரயாகையில் 1925-இல் அச்சான பதிப்பில் அவை இருந்தன." },
        { n: "54", title: "54 என அச்சான 44", body: "கங்கா லஹரியின் 1898 பம்பாய்ப் பதிப்பில் ஒரு சுலோகத்தின் எண் பத்து கூடுதலாக அச்சாகியுள்ளது. எண்ணைச் சரிசெய்தோம்; மூலக் குறிப்பு அதைச் சொல்கிறது." },
        { n: "13", title: "யாரும் படமெடுக்காத பக்கம்", body: "வேதாங்க ஜோதிஷத்தின் 11 முதல் 13 வரையான சுலோகங்கள் ஒரே ஒரு படியை நம்பி நிற்கின்றன. 1908 புத்தகத்தின் இரண்டு மின்வருடல்களிலும் அந்தப் பக்கம் இல்லை." },
        { n: "1888", title: "மீண்டும் தட்டச்சான முழுக் காண்டம்", body: "எங்கள் ராமாயணத்தின் கடைசிக் காண்டமும், இரண்டாம் காண்டத்தின் பாதிக்கு மேலும், 1888-இல் பம்பாயில் அச்சான புத்தகத்தின் படங்களிலிருந்து புதிதாகத் தட்டச்சு செய்யப்பட்டன." },
      ],
    },
    from: {
      h2: "ஒவ்வொரு நூலும் எங்கிருந்து வந்தது",
      lead: "இதே குறிப்புகள் செயலியில் நூல்களின் அடியிலும் உள்ளன.",
      find: "நூலைத் தேடுங்கள்", none: "அந்தப் பெயரில் இங்கே எதுவும் இல்லை.",
      marks: ["வெளிப் படியோடு இன்னும் ஒப்பிடப்படவில்லை", "வேறொரு மின்படியோடு ஒப்பிடப்பட்டது", "பழைய அச்சுப் புத்தகத்தோடு ஒப்பிட்டுப் படிக்கப்பட்டது"],
      short: ["ஒப்பிட வேண்டும்", "மின்படி", "அச்சுப் புத்தகம்"],
      loading: "குறிப்பு திறக்கிறது…",
    },
    gap: {
      h2: "எதை விட்டுவிட்டோம்?",
      body: "பட்டியலில் இடைவெளிகள் உண்டு. அவற்றை முதலில் காண்பவர், அந்த நூலோடு வளர்ந்தவராகவே இருப்பார். உங்கள் நூல் இங்கே இல்லையென்றால், அதன் பெயரைச் சொல்லுங்கள்.",
      cta: "ஒரு நூலைச் சொல்லுங்கள்", subject: "அக்ஷராவின் பட்டியலில் விடுபட்ட நூல்", mail: "நூல்:\n\nமொழி:\n\nஉங்களுக்கு எப்படித் தெரியும்:\n",
    },
  },
  story: {
    title: "எங்கள் கதை",
    h1: "மூவாயிரம் ஆண்டுகளாகக் கைமாறி வரும் ஒரு வரி.",
    sub: "அது உங்களிடம் எப்படி வந்தது, அதை வைத்து நாங்கள் என்ன செய்ய முயல்கிறோம் என்பதே இக்கதை.",
    gem: "இவை அனைத்தும் என்னில் கோக்கப்பட்டுள்ளன, நூலில் முத்துக்கள் போல.",
    gemRef: "பகவத் கீதை 7.7",
    gemNote: "முத்துக்களைக் காண்கிறீர்கள். நூலைக் காண்பதில்லை; அதுவின்றி வெறும் குவியலே. நூலுக்கு சமஸ்கிருதத்தில் சூத்ரம் என்று பெயர்.",
    voice: {
      h2: "முதலில் அது ஒரு குரல்.",
      sa: "அக்³நிமீளே புரோஹிதம் யஜ்ஞஸ்ய தே³வம்ருத்விஜம்", iast: "",
      en: "முன்னே நிறுத்தப்பட்ட புரோகிதரும், வேள்வியின் தேவரும், உரிய காலத்தில் வேள்வி செய்பவருமான அக்னியைப் போற்றுகிறேன்.",
      ref: "ரிக் வேதம் 1.1.1, அதன் முதல் வரி",
      body: [
        "ரிக் வேதம் ஏறக்குறைய கி.மு. 1500 முதல் 1200 வரை உருவானது. பல நூற்றாண்டுகளுக்கு அது எழுதப்படவே இல்லை. மாணவர்கள் கேட்டே கற்றார்கள்.",
        "பிறகு சொற்களை இணை இணையாக வைத்து மீண்டும் கற்றார்கள்: முதல் சொல் இரண்டாவதோடு, இரண்டாவது மூன்றாவதோடு. ஒரு சொல் நழுவினால் வரிசை உடையும்; யாராவது கவனித்துவிடுவார்கள்.",
      ],
      play: "இணைகளாகச் சொல்லுங்கள்", again: "இன்னொரு முறை", step: "இப்படி ஓதும் முறைக்கு க்ரமம், அதாவது ‘அடி’, என்று பெயர்.",
    },
    leaf: {
      h2: "பிறகு அது ஓர் ஓலை.",
      body: ["பனையோலைகளைக் காயவைத்து மெருகேற்றி, எழுத்தாணியால் எழுத்துகளைக் கீறி, கீறல்களில் விளக்குக் கரியைத் தேய்ப்பார்கள். வெப்பமும் பூச்சிகளும் கடைசியில் ஓலையை அழித்துவிடும். பழைய நூல்கள் இன்று இருப்பதற்குக் காரணம், யாரோ ஒருவர், மீண்டும் மீண்டும், உட்கார்ந்து படியெடுத்ததுதான்."],
    },
    press: {
      h2: "பிறகு அது ஓர் அச்சுப் பக்கம்.",
      body: ["பத்தொன்பதாம் நூற்றாண்டிலிருந்து பம்பாய், காசி, பிரயாகை, ஸ்ரீநகர் அச்சகங்கள் பழைய நூல்களை அச்செழுத்தில் கோத்தன. அப்பதிப்புகளின் பதிப்புரிமை இப்போது முடிந்துவிட்டது. நாங்கள் ஒப்பிட்டுப் படிப்பவை 1888-க்கும் 1929-க்கும் இடையே அச்சானவை."],
    },
    screen: {
      h2: "இப்போது அது உங்கள் தொலைபேசியில்.",
      body: ["தன்னார்வலர்கள் அப்பக்கங்களில் பலவற்றைத் தட்டச்சு செய்து எல்லோருக்கும் கொடுத்தார்கள். அவர்களின் உழைப்பிலிருந்து தொடங்கி, பழைய புத்தகங்களோடு ஒப்பிட்டு, முதல்முறை படிப்பவருக்கு இல்லாத ஒன்றைச் சேர்க்கிறோம்: பக்கத்தில் அமர்ந்து, இந்த வரிக்கு என்ன பொருள் என்று சொல்லும் ஒருவர்."],
    },
    waiting: "ரிக் வேதமே எங்கள் பட்டியலில் இருக்கிறது, ஆனால் இன்னும் அலமாரியில் இல்லை. அதில் 10,600 மந்திரங்கள்; தன் முறைக்காகக் காத்திருக்கிறது.",
    why: {
      h2: "ஏன் இதைச் செய்கிறோம்",
      body: [
        "நம்மில் பலர் இந்நூல்களைத் துண்டு துண்டாகவே சந்திக்கிறோம். திருமண அழைப்பிதழில் ஒரு வரி. துக்க வீட்டில் ஒரு சுலோகம். அலுவலகச் சுவரில் கீதை 2.47-இன் ஒரு பாதி; மறு பாதி விடுபட்டிருக்கும்.",
        "அக்ஷரா அத்துண்டுகளை அவை வந்த இடத்திலேயே மீண்டும் வைக்கிறது; யாரும் கற்றுத்தராத ஒருவருக்கு அவற்றை விளக்குகிறது.",
      ],
    },
    name: {
      h2: "ஏன் ‘அக்ஷரா’ என்ற பெயர்",
      body: ["சமஸ்கிருதத்தில் ஓர் எழுத்துக்குச் சாதாரணப் பெயரே அக்ஷரம். கீதையில் அதே சொல் பிரம்மத்துக்கும் பெயர்: தேயாதது. ஒரே சொல் இரண்டையும் குறிப்பது எங்களுக்குப் பிடித்திருந்தது."],
      parts: [["அ", "இல்லை"], ["க்ஷர", "கரைந்து போவது"], ["அக்ஷர", "எழுத்து; அழியாதது"]],
    },
    who: {
      h2: "குறிப்புகளை எழுதுவது யார்",
      body: ["முதலில் எழுதுவது இயந்திரம். நீங்கள் பிறகு கண்டுபிடிப்பதைவிட, இங்கேயே சொல்லிவிடுவது நல்லது."],
      steps: [
        "ஒரு AI, மூலத்திலிருந்தே மொழிபெயர்ப்பையும் குறிப்பையும் எழுதுகிறது; யாருடைய நவீன மொழிபெயர்ப்பிலிருந்தும் அல்ல.",
        "அதை எழுதாத இரண்டாவது AI, ஒவ்வொரு வரியையும் மூலத்தோடு ஒப்பிட்டு, மாற்றியவற்றைப் பட்டியலிடுகிறது. ராமாயணத்தின் கடைசிக் காண்டத்தில் பத்து சர்க்கங்களில், 139 பகுதிகளில் 55 மாறின.",
        "எழுத்துகளே சந்தேகமாக இருந்தால், பழைய அச்சுப் புத்தகம் முடிவு செய்கிறது.",
        "அறிஞர் யாரும் இன்னும் மதிப்பாய்வு செய்யவில்லை. செய்யும்போது, அவர் யார் என்று சொல்வோம்.",
      ],
    },
    vows: {
      h2: "எங்களிடம் நீங்கள் எதிர்பார்க்கக்கூடியவை",
      items: [
        ["கடினமான சுலோகங்களை மென்மையாக்க மாட்டோம்.", "ஒரு வரி ஒரு சாதிக்கோ பெண்களுக்கோ அநீதியாக இருந்தால், அது சொல்வதையே மொழிபெயர்த்து, குறிப்பில் அதைச் சொல்வோம்."],
        ["சொல்லாமல் ஒரு பக்கம் சாய மாட்டோம்.", "மரபுகள் வேறுபடும்போது, யார் எப்படிப் படிக்கிறார்கள் என்று குறிப்பு சொல்லும்."],
        ["சுலோகத்தைக் காட்டிப் பயமுறுத்த மாட்டோம்.", "சாபங்கள் இல்லை, ‘இதைச் செய், இல்லாவிட்டால்’ என்பதும் இல்லை."],
        ["உங்களைப் பின்தொடர மாட்டோம்.", "விளம்பரம் இல்லை, கண்காணிப்பு இல்லை, கணக்கு இல்லை."],
        ["தவறு செய்தால் திருத்துவோம்.", "ஒவ்வொரு சுலோகத்துக்கும் ஓர் எண் உண்டு. அதை அனுப்புங்கள்; பார்ப்போம்."],
      ],
    },
    days: {
      h2: "இதுவரை",
      items: [
        { when: "2026 நவம்பர் 5", title: "பட்டியல்", body: "எங்களுக்குப் பெயர் தெரிந்த எல்லா நூல்களும் ஒரே பக்கத்தில். அவற்றில் பத்தொன்பது எழுதி முடிந்திருந்தன." },
        { when: "நவம்பர் 7", title: "விதி", body: "ஆறு சுலோகங்களைச் சோதித்தோம், மூன்றில் பிழை. அன்றிலிருந்து இரண்டாம் முறை படிக்காமல் எதுவும் சேர்வதில்லை." },
        { when: "டிசம்பர் 15", title: "ராமசரிதமானஸ்", body: "ஏழு காண்டங்களும், மூன்று மொழிகளில்." },
        { when: "டிசம்பர் 23", title: "758 பிழைகள்", body: "அதன் மூலத்தை 1925 பதிப்போடு ஒப்பிட்டுத் திருத்தினோம்." },
        { when: "டிசம்பர் 27", title: "முழுமையான {done} நூல்கள்", body: "புதியது ராமாயணம்: ஏழு காண்டங்களும், 23,470 சுலோகங்கள், தற்போது ஆங்கிலத்தில் மட்டும்." },
        { when: "2027 பிப்ரவரி", title: "App Store", body: "நூல் உங்களை வந்தடைகிறது." },
      ],
    },
    end: { h2: "அடுத்த பகுதியில் நீங்கள் இருக்கிறீர்கள்.", body: "திறக்கும் நாளன்று ஒரே ஒரு மின்னஞ்சல்." },
  },
  legal: {
    title: "சட்டக் குறிப்புகள்",
    h1: "சட்டப் பகுதி, எளிய சொற்களில்.",
    lead: "மூன்று பக்கங்கள்; ஒவ்வொன்றும் என்ன சொல்கிறது என்பது இங்கே, நின்றபடியே படித்துவிடும் அளவுக்குச் சுருக்கமாக.",
    read: "முழுவதும் படியுங்கள்", english: "(ஆங்கிலத்தில்)",
    tabs: { home: "சுருக்கமாக", privacy: "தனியுரிமைக் கொள்கை", terms: "விதிமுறைகள்", licences: "உரிமங்களும் நன்றியும்" },
    privacy: [
      "செயலியில் கணக்கு இல்லை, விளம்பரம் இல்லை, கண்காணிப்பு இல்லை. நீங்கள் படிப்பது உங்கள் தொலைபேசியிலேயே இருக்கும்.",
      "இந்தத் தளம் உங்கள் மொழியையும் எழுத்தின் அளவையும் உங்கள் உலாவியிலேயே நினைவில் வைக்கிறது; வேறெதையும் இல்லை.",
      "வெளியீட்டு மின்னஞ்சலுக்காக எங்களுக்கு எழுதினால், உங்கள் முகவரியை அதற்காக ஒரே ஒரு முறை பயன்படுத்துவோம்.",
    ],
    terms: [
      "இங்குள்ள எதையும் படியுங்கள்; எங்கிருந்து என்று சொல்லி மேற்கோள் காட்டுங்கள்.",
      "பழைய நூல்கள் அனைவருக்கும் சொந்தம். மொழிபெயர்ப்பும் குறிப்புகளும் வடிவமைப்பும் எங்களுடையவை; அவற்றை முழுமையாக மறுவெளியீடு செய்ய வேண்டாம்.",
      "அக்ஷரா எந்த மரபின் சார்பிலும் பேசுவதில்லை; ஆசிரியர், மருத்துவர், வழக்கறிஞர் ஆகியோருக்கு மாற்றும் அல்ல.",
    ],
    licences: [
      "விக்கிமூலத் தன்னார்வலர்கள், பழைய புத்தகங்களை மின்வருடிய நூலகங்கள், நீங்கள் படிக்கும் இந்த எழுத்துகளை வரைந்தவர்கள்.",
      "யாரிடமிருந்து எதை எடுத்தோம், எந்த உரிமத்தின் கீழ், எதை மாற்றினோம்.",
    ],
    wrong: { h2: "ஏதேனும் தவறாக இருக்கிறதா?", body: "ஒரு சுலோகம், ஒரு கூற்று, அல்லது உங்களுக்குச் சொந்தமான ஏதோ ஒன்று. எங்களுக்கு எழுதுங்கள்; சுலோக எண் இருந்தால் சேர்த்து அனுப்புங்கள், பார்ப்போம்.", cta: "எங்களுக்கு எழுதுங்கள்" },
  },
};

export const PAGES: Record<Locale, Pages> = { en, hi, ta };

/** The first line of the Ṛgveda, one word overlapping the next, as krama-pāṭha steps through it. */
export const KRAMA: Record<Locale, string[]> = {
  en: ["अग्निमीळे", "ईळे पुरोहितम्", "पुरोहितं यज्ञस्य", "यज्ञस्य देवम्", "देवमृत्विजम्"],
  hi: ["अग्निमीळे", "ईळे पुरोहितम्", "पुरोहितं यज्ञस्य", "यज्ञस्य देवम्", "देवमृत्विजम्"],
  ta: ["அக்³நிமீளே", "ஈளே புரோஹிதம்", "புரோஹிதம் யஜ்ஞஸ்ய", "யஜ்ஞஸ்ய தே³வம்", "தே³வம்ருத்விஜம்"],
};
export const KRAMA_IAST = ["agnim īḷe", "īḷe purohitam", "purohitaṃ yajñasya", "yajñasya devam", "devam ṛtvijam"];

/** Bhagavad Gītā 7.7, second line, as the app has it. */
export const GITA_7_7 = { sa: "मयि सर्वमिदं प्रोतं सूत्रे मणिगणा इव ॥", ta: "மயி ஸர்வமித³ம் ப்ரோதம் ஸூத்ரே மணிக³ணா இவ ॥", iast: "mayi sarvam idaṃ protaṃ sūtre maṇigaṇā iva" };
