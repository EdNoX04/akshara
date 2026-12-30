/*
 * Every word on the site, in three languages. Hindi and Tamil are drafts until
 * a native reader has been through them.
 *
 * One script per language, as in the app: English shows Sanskrit in Devanagari
 * with the Roman beside it, Hindi stays in Devanagari, Tamil shows Sanskrit in
 * Tamil letters. Figures come from the app's release build
 * (akshara-ios/Config/AppStore/listing.md); change them there first.
 */

export const LOCALES = ["en", "hi", "ta"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_LABEL: Record<Locale, string> = { en: "English", hi: "हिन्दी", ta: "தமிழ்" };
export const LOCALE_SHORT: Record<Locale, string> = { en: "EN", hi: "हि", ta: "த" };
/** The language tag for Sanskrit in the reader's script. */
export const SA_LANG: Record<Locale, string> = { en: "sa", hi: "sa", ta: "sa-Taml" };

/* ------------------------------------------------------------ the twelve books */

type L3 = Record<Locale, string>;
export type BookInfo = { id: string; label: L3; sub: string; tamil?: boolean; name: L3; extent: L3; line: L3 };

export const BOOKS_12: BookInfo[] = [
  {
    id: "gita", sub: "Bhagavad Gītā",
    label: { en: "भगवद्गीता", hi: "भगवद्गीता", ta: "பகவத் கீதை" },
    name: { en: "Bhagavad Gītā", hi: "भगवद्गीता", ta: "பகவத் கீதை" },
    extent: { en: "700 verses, 18 chapters", hi: "700 श्लोक, 18 अध्याय", ta: "700 சுலோகங்கள், 18 அத்தியாயங்கள்" },
    line: { en: "A warrior puts down his bow and asks what he should do.", hi: "एक योद्धा धनुष रख देता है और पूछता है कि अब क्या करे।", ta: "ஒரு வீரன் வில்லைக் கீழே வைத்து, என்ன செய்வது என்று கேட்கிறான்." },
  },
  {
    id: "manas", sub: "Rāmcaritmānas",
    label: { en: "रामचरितमानस", hi: "रामचरितमानस", ta: "ராமசரிதமானஸ்" },
    name: { en: "Rāmcaritmānas", hi: "रामचरितमानस", ta: "ராமசரிதமானஸ்" },
    extent: { en: "Seven books, complete", hi: "सातों काण्ड, पूरे", ta: "ஏழு காண்டங்களும், முழுமையாக" },
    line: { en: "Rāma’s story as Tulsīdās told it, in the language people spoke.", hi: "तुलसीदास की कही रामकथा, लोगों की अपनी बोली में।", ta: "துளசிதாசர் மக்கள் பேசிய மொழியில் சொன்ன ராமர் கதை." },
  },
  {
    id: "isha", sub: "Īśopaniṣad",
    label: { en: "ईशोपनिषद्", hi: "ईशोपनिषद्", ta: "ஈஶோபநிடதம்" },
    name: { en: "Īśa Upaniṣad", hi: "ईशोपनिषद्", ta: "ஈஶோபநிடதம்" },
    extent: { en: "18 verses", hi: "18 मन्त्र", ta: "18 மந்திரங்கள்" },
    line: { en: "Its first verse asks you to let go, and so enjoy.", hi: "पहला ही मन्त्र कहता है: त्याग करो, और उसी से भोगो।", ta: "முதல் மந்திரமே சொல்கிறது: பற்றை விடு, அதனாலேயே அனுபவி." },
  },
  {
    id: "katha", sub: "Kaṭhopaniṣad",
    label: { en: "कठोपनिषद्", hi: "कठोपनिषद्", ta: "கடோபநிடதம்" },
    name: { en: "Kaṭha Upaniṣad", hi: "कठोपनिषद्", ta: "கடோபநிடதம்" },
    extent: { en: "119 verses", hi: "119 मन्त्र", ta: "119 மந்திரங்கள்" },
    line: { en: "A boy goes to the house of Death and asks what comes after.", hi: "एक बालक यम के घर जाकर पूछता है कि मृत्यु के बाद क्या है।", ta: "ஒரு சிறுவன் யமனின் வீட்டுக்குச் சென்று, மரணத்துக்குப் பின் என்ன என்று கேட்கிறான்." },
  },
  {
    id: "mandukya", sub: "Māṇḍūkyopaniṣad",
    label: { en: "माण्डूक्योपनिषद्", hi: "माण्डूक्योपनिषद्", ta: "மாண்டூக்யோபநிடதம்" },
    name: { en: "Māṇḍūkya Upaniṣad", hi: "माण्डूक्योपनिषद्", ta: "மாண்டூக்யோபநிடதம்" },
    extent: { en: "12 verses", hi: "12 मन्त्र", ta: "12 மந்திரங்கள்" },
    line: { en: "Twelve verses about one syllable: Om.", hi: "एक अक्षर पर बारह मन्त्र: ओम्।", ta: "ஓர் எழுத்தைப் பற்றிப் பன்னிரண்டு மந்திரங்கள்: ஓம்." },
  },
  {
    id: "yoga", sub: "Yogasūtra",
    label: { en: "योगसूत्र", hi: "योगसूत्र", ta: "யோக சூத்திரங்கள்" },
    name: { en: "Yoga Sūtra", hi: "योगसूत्र", ta: "யோக சூத்திரங்கள்" },
    extent: { en: "196 sūtras, 4 chapters", hi: "196 सूत्र, 4 पाद", ta: "196 சூத்திரங்கள், 4 பாதங்கள்" },
    line: { en: "What the mind does all day, and how it grows quiet.", hi: "मन दिन भर क्या करता है, और कैसे शान्त होता है।", ta: "மனம் நாள் முழுதும் என்ன செய்கிறது, எப்படி அமைதியாகிறது." },
  },
  {
    id: "vishnu", sub: "Viṣṇusahasranāma",
    label: { en: "विष्णुसहस्रनाम", hi: "विष्णुसहस्रनाम", ta: "விஷ்ணு சகஸ்ரநாமம்" },
    name: { en: "Viṣṇu Sahasranāma", hi: "विष्णुसहस्रनाम", ta: "விஷ்ணு சகஸ்ரநாமம்" },
    extent: { en: "1,000 names in 108 verses", hi: "108 श्लोकों में 1,000 नाम", ta: "108 சுலோகங்களில் 1,000 நாமங்கள்" },
    line: { en: "A thousand names, spoken by Bhīṣma from his bed of arrows.", hi: "शरशय्या पर लेटे भीष्म के कहे एक हज़ार नाम।", ta: "அம்புப் படுக்கையிலிருந்து பீஷ்மர் சொன்ன ஆயிரம் நாமங்கள்." },
  },
  {
    id: "lalita", sub: "Lalitāsahasranāma",
    label: { en: "ललितासहस्रनाम", hi: "ललितासहस्रनाम", ta: "லலிதா சகஸ்ரநாமம்" },
    name: { en: "Lalitā Sahasranāma", hi: "ललितासहस्रनाम", ta: "லலிதா சகஸ்ரநாமம்" },
    extent: { en: "1,000 names in 182½ verses", hi: "182½ श्लोकों में 1,000 नाम", ta: "182½ சுலோகங்களில் 1,000 நாமங்கள்" },
    line: { en: "A thousand names for the Goddess, from Śrīmātā, the Mother, onward.", hi: "देवी के एक हज़ार नाम, ‘श्रीमाता’ से आरम्भ।", ta: "‘ஸ்ரீமாதா’ எனத் தொடங்கும் தேவியின் ஆயிரம் நாமங்கள்." },
  },
  {
    id: "saundarya", sub: "Saundaryalaharī",
    label: { en: "सौन्दर्यलहरी", hi: "सौन्दर्यलहरी", ta: "சௌந்தர்ய லஹரி" },
    name: { en: "Saundarya Laharī", hi: "सौन्दर्यलहरी", ta: "சௌந்தர்ய லஹரி" },
    extent: { en: "100 verses", hi: "100 श्लोक", ta: "100 சுலோகங்கள்" },
    line: { en: "The Wave of Beauty: a hundred verses to the Goddess, credited to Śaṅkara.", hi: "सौन्दर्य की लहर: देवी के लिए सौ श्लोक, परम्परा से शङ्कर के।", ta: "அழகின் அலை: தேவிக்கு நூறு சுலோகங்கள், மரபுப்படி ஶங்கரருடையவை." },
  },
  {
    id: "tandava", sub: "Śivatāṇḍavastotra",
    label: { en: "शिवताण्डवस्तोत्र", hi: "शिवताण्डवस्तोत्र", ta: "சிவ தாண்டவ ஸ்தோத்திரம்" },
    name: { en: "Śiva Tāṇḍava Stotra", hi: "शिवताण्डवस्तोत्र", ta: "சிவ தாண்டவ ஸ்தோத்திரம்" },
    extent: { en: "15 verses", hi: "15 श्लोक", ta: "15 சுலோகங்கள்" },
    line: { en: "Śiva’s dance, in verses that sound like the drum. Credited to Rāvaṇa.", hi: "शिव का नृत्य, डमरू जैसे बजते छन्दों में। परम्परा से रावण का।", ta: "உடுக்கை போல ஒலிக்கும் சுலோகங்களில் சிவனின் நடனம். மரபுப்படி இராவணன் பாடியது." },
  },
  {
    id: "chalisa", sub: "Hanumān Cālīsā",
    label: { en: "हनुमान् चालीसा", hi: "हनुमान चालीसा", ta: "அனுமான் சாலீசா" },
    name: { en: "Hanumān Cālīsā", hi: "हनुमान चालीसा", ta: "அனுமான் சாலீசா" },
    extent: { en: "40 caupāīs and 3 dohās", hi: "40 चौपाइयाँ और 3 दोहे", ta: "40 சௌபாயிகள், 3 தோஹாக்கள்" },
    line: { en: "You may know it by heart already. Here is what each line says.", hi: "शायद आपको कण्ठस्थ हो। यहाँ हर पंक्ति का अर्थ है।", ta: "உங்களுக்கு மனப்பாடமாக இருக்கலாம். ஒவ்வொரு வரியும் என்ன சொல்கிறது என்பது இங்கே." },
  },
  {
    id: "tiruppavai", sub: "Tiruppāvai", tamil: true,
    label: { en: "திருப்பாவை", hi: "तिरुप्पावै", ta: "திருப்பாவை" },
    name: { en: "Tiruppāvai", hi: "तिरुप्पावै", ta: "திருப்பாவை" },
    extent: { en: "30 songs, in Tamil", hi: "30 गीत, मूल तमिल में", ta: "30 பாசுரங்கள்" },
    line: { en: "Āṇḍāḷ’s songs for the cold early mornings of Mārgaḻi.", hi: "मार्गशीर्ष की ठण्डी भोर के लिए आण्डाल के गीत।", ta: "மார்கழிக் குளிரின் அதிகாலைகளுக்கு ஆண்டாள் பாடியவை." },
  },
];

/* ------------------------------------------------------------ all forty-six */

export type Shelf = { id: string; name: string; works: string[] };
/** The catalogue's ids for the names on each shelf, in the same order. */
export const SHELF_IDS: Record<string, string[]> = {
  upanishad: ["isha", "kena", "katha", "prashna", "mundaka", "mandukya", "taittiriya", "aitareya", "shvetashvatara"],
  gita: ["gita", "ramcharitmanas"],
  sutra: ["yogasutra", "samkhya", "shivasutra", "naradabhakti", "spanda-karika", "pratyabhijna-hridaya", "vedanga-jyotisha"],
  veda: ["gayatri-mantra", "mahamrityunjaya", "purusha-sukta", "nasadiya-sukta", "devi-sukta", "shri-sukta", "narayana-sukta", "ganapati-atharvashirsha"],
  names: ["vishnu-sahasranama", "lalita-sahasranama"],
  shiva: ["shiva-tandava", "shiva-mahimna", "lingashtakam", "rudrashtakam", "dakshinamurti-stotra", "nirvana-shatkam"],
  devi: ["soundarya-lahari", "mahishasuramardini", "kanakadhara", "annapurna-stotra", "ganga-lahari"],
  vishnu: ["hanuman-chalisa", "rama-raksha", "mukundamala", "hari-stotra", "bhaja-govindam", "aditya-hridayam"],
  tamil: ["tiruppavai"],
};
/** The order is also the balance: it breaks level into two columns and into three. */
export const SHELVES: Record<Locale, Shelf[]> = {
  en: [
    { id: "veda", name: "Vedic hymns and mantras", works: ["Gāyatrī Mantra", "Mahāmṛtyuñjaya Mantra", "Puruṣa Sūkta", "Nāsadīya Sūkta", "Devī Sūkta", "Śrī Sūkta", "Nārāyaṇa Sūkta", "Gaṇapati Atharvaśīrṣa"] },
    { id: "upanishad", name: "Upaniṣads", works: ["Īśa", "Kena", "Kaṭha", "Praśna", "Muṇḍaka", "Māṇḍūkya", "Taittirīya", "Aitareya", "Śvetāśvatara"] },
    { id: "gita", name: "Gītā and Rāmāyaṇa", works: ["Bhagavad Gītā", "Rāmcaritmānas"] },
    { id: "devi", name: "For the Goddess", works: ["Saundarya Laharī", "Mahiṣāsuramardinī", "Kanakadhārā", "Annapūrṇā Stotra", "Gaṅgā Laharī"] },
    { id: "vishnu", name: "For Viṣṇu, Rāma, Hanumān and Sūrya", works: ["Hanumān Cālīsā", "Rāmarakṣā", "Mukundamālā", "Hari Stotra", "Bhaja Govindam", "Āditya Hṛdayam"] },
    { id: "tamil", name: "Tamil", works: ["Tiruppāvai"] },
    { id: "shiva", name: "For Śiva", works: ["Śiva Tāṇḍava", "Śivamahimna", "Liṅgāṣṭakam", "Rudrāṣṭakam", "Dakṣiṇāmūrti Stotra", "Nirvāṇa Ṣaṭkam"] },
    { id: "names", name: "The Thousand Names", works: ["Viṣṇu Sahasranāma", "Lalitā Sahasranāma"] },
    { id: "sutra", name: "Sūtras and kārikās", works: ["Yoga Sūtra", "Sāṃkhya Kārikā", "Śiva Sūtra", "Nārada Bhakti Sūtra", "Spanda Kārikā", "Pratyabhijñā Hṛdaya", "Vedāṅga Jyotiṣa"] },
  ],
  hi: [
    { id: "veda", name: "वैदिक सूक्त और मन्त्र", works: ["गायत्री मन्त्र", "महामृत्युञ्जय मन्त्र", "पुरुष सूक्त", "नासदीय सूक्त", "देवी सूक्त", "श्री सूक्त", "नारायण सूक्त", "गणपति अथर्वशीर्ष"] },
    { id: "upanishad", name: "उपनिषद्", works: ["ईश", "केन", "कठ", "प्रश्न", "मुण्डक", "माण्डूक्य", "तैत्तिरीय", "ऐतरेय", "श्वेताश्वतर"] },
    { id: "gita", name: "गीता और रामकथा", works: ["भगवद्गीता", "रामचरितमानस"] },
    { id: "devi", name: "देवी के लिए", works: ["सौन्दर्यलहरी", "महिषासुरमर्दिनी", "कनकधारा", "अन्नपूर्णा स्तोत्र", "गङ्गा लहरी"] },
    { id: "vishnu", name: "विष्णु, राम, हनुमान और सूर्य के लिए", works: ["हनुमान चालीसा", "रामरक्षा", "मुकुन्दमाला", "हरि स्तोत्र", "भज गोविन्दम्", "आदित्य हृदयम्"] },
    { id: "tamil", name: "तमिल", works: ["तिरुप्पावै"] },
    { id: "shiva", name: "शिव के लिए", works: ["शिवताण्डव", "शिवमहिम्न", "लिङ्गाष्टकम्", "रुद्राष्टकम्", "दक्षिणामूर्ति स्तोत्र", "निर्वाण षट्कम्"] },
    { id: "names", name: "सहस्रनाम", works: ["विष्णु सहस्रनाम", "ललिता सहस्रनाम"] },
    { id: "sutra", name: "सूत्र और कारिकाएँ", works: ["योगसूत्र", "सांख्यकारिका", "शिवसूत्र", "नारदभक्तिसूत्र", "स्पन्दकारिका", "प्रत्यभिज्ञाहृदय", "वेदाङ्ग ज्योतिष"] },
  ],
  ta: [
    { id: "tamil", name: "தமிழ்", works: ["திருப்பாவை"] },
    { id: "vishnu", name: "விஷ்ணு, ராமர், அனுமன், சூரியனுக்கு", works: ["அனுமான் சாலீசா", "ராம ரக்ஷா", "முகுந்தமாலை", "ஹரி ஸ்தோத்திரம்", "பஜ கோவிந்தம்", "ஆதித்ய ஹிருதயம்"] },
    { id: "veda", name: "வேத சூக்தங்களும் மந்திரங்களும்", works: ["காயத்ரி மந்திரம்", "மகாமிருத்யுஞ்ஜய மந்திரம்", "புருஷ சூக்தம்", "நாசதீய சூக்தம்", "தேவி சூக்தம்", "ஸ்ரீ சூக்தம்", "நாராயண சூக்தம்", "கணபதி அதர்வசீர்ஷம்"] },
    { id: "upanishad", name: "உபநிடதங்கள்", works: ["ஈஶ", "கேந", "கட", "பிரஶ்ந", "முண்டக", "மாண்டூக்ய", "தைத்திரீய", "ஐதரேய", "ஶ்வேதாஶ்வதர"] },
    { id: "gita", name: "கீதையும் ராமகதையும்", works: ["பகவத் கீதை", "ராமசரிதமானஸ்"] },
    { id: "devi", name: "தேவிக்கு", works: ["சௌந்தர்ய லஹரி", "மகிஷாசுரமர்த்தினி", "கனகதாரா", "அன்னபூர்ணா ஸ்தோத்திரம்", "கங்கா லஹரி"] },
    { id: "shiva", name: "சிவனுக்கு", works: ["சிவ தாண்டவம்", "சிவ மகிம்ன ஸ்தோத்திரம்", "லிங்காஷ்டகம்", "ருத்ராஷ்டகம்", "தட்சிணாமூர்த்தி ஸ்தோத்திரம்", "நிர்வாண ஷட்கம்"] },
    { id: "names", name: "சகஸ்ரநாமங்கள்", works: ["விஷ்ணு சகஸ்ரநாமம்", "லலிதா சகஸ்ரநாமம்"] },
    { id: "sutra", name: "சூத்திரங்களும் காரிகைகளும்", works: ["யோக சூத்திரங்கள்", "சாங்கிய காரிகை", "சிவ சூத்திரங்கள்", "நாரத பக்தி சூத்திரங்கள்", "ஸ்பந்த காரிகை", "பிரத்யபிஞ்ஞா ஹிருதயம்", "வேதாங்க ஜோதிஷம்"] },
  ],
};

/* ------------------------------------------------------------ the words */

type Step = { when: string; title: string; body: string; state: "done" | "now" | "next" };
export type Copy = {
  meta: { title: string };
  skip: string;
  word: string;
  brand: string;
  nav: { label: string; notify: string; home: string };
  lang: string;
  size: { label: string; names: [string, string, string, string] };
  world: Record<"red" | "white" | "black", { god: string; sa: string; act: string }>;
  hero: { h1: [string, string]; sub: string; cta: string; when: string; hint: string };
  colours: { say: string; ref: string; note: string };
  verse: { ref: string; original: string; say: string; meaning: string; note: string; noteLead: string };
  phone: { h2: string; group: string; tour: { name: string; line: string; alt: string }[] };
  whole: { h2: string; body: string; ref: string };
  wheel: { h2: string; how: string; prev: string; next: string; of: string };
  list: { h2: string; lead: string; begin: string; adding: string; addingBody: string; cta: string };
  feel: { h2: string; lead: string; group: string; ref: string };
  card: { ask: string; title: string; send: string; save: string; copy: string; copied: string; close: string; alt: string };
  quiet: { h2: string; body: string; three: [string, string, string] };
  drum: { h2: string; body: string; ref: string; strike: string; again: string; count: string; done: string };
  source: { h2: string; body: string[]; report: string; subject: string };
  name: { sa: string; iast: string; en: string; ref: string; body: string };
  stage: { h2: string; steps: Step[] };
  launch: { h2: string; body: string; platform: string; alt: string };
  notify: { button: string; write: string; shareAsk: string; share: string; shared: string; hint: string; or: string; copy: string; copied: string; subject: string; body: string; email: string; sending: string; fine: string; done: string; error: string };
  footer: { note: string; privacy: string; terms: string; contact: string; rights: string; top: string; english: string };
  notFound: { word: string; title: string; body: string; back: string };
};

const en: Copy = {
  meta: { title: "Akshara — Hindu scripture, one verse at a time" },
  skip: "Skip to content",
  word: "अक्षर",
  brand: "Akshara",
  nav: { label: "The three worlds of this page", notify: "Email me at launch", home: "Akshara, top of the page" },
  lang: "Language",
  size: { label: "Text size", names: ["Smaller", "Normal", "Larger", "Largest"] },
  world: {
    red: { god: "Brahmā", sa: "ब्रह्मा", act: "who begins" },
    white: { god: "Viṣṇu", sa: "विष्णु", act: "who keeps" },
    black: { god: "Śiva", sa: "शिव", act: "who ends" },
  },
  hero: {
    h1: ["Everyone quotes the Gītā.", "Now read it for yourself."],
    sub: "Akshara is an iPhone app for Hindu scripture, one verse at a time, explained in plain words: 46 complete texts in English, हिन्दी and தமிழ், and the whole Rāmāyaṇa in English. You don’t need to know Sanskrit, or to have read any of this before.",
    cta: "Email me at launch",
    when: "On the App Store in February 2027",
    hint: "Scroll, or move the lamp across the gold",
  },
  colours: {
    say: "Red, white and black",
    ref: "Śvetāśvatara Upaniṣad 4.5",
    note: "Later readers gave the three colours to three gods: Brahmā who begins things, Viṣṇu who keeps them, Śiva who ends them. You are about to scroll through all three.",
  },
  verse: {
    ref: "Bhagavad Gītā 2.47",
    original: "First, the verse",
    say: "how to say it",
    meaning: "Then what it says",
    note: "Then a note, in plain words",
    noteLead: "Our own note, written with the help of AI, for someone meeting this verse for the first time.",
  },
  phone: {
    h2: "Look inside the app.",
    group: "Pages of the app",
    tour: [
      { name: "Read", line: "Every verse opens the way you have just seen: the original, how to say it, what it means, and a note. It remembers where you stopped.", alt: "The Akshara app on an iPhone, open at Bhagavad Gītā 2.47" },
      { name: "At night", line: "The page goes dark with the room, and the verse stays easy to read.", alt: "The same page in its night colours, at Bhagavad Gītā 2.20" },
      { name: "Each morning", line: "One verse to begin the day with. Or say how you are, and get one for that.", alt: "The Today page, with a greeting and the verse of the day" },
      { name: "Who is who", line: "The gods, the sages and their families on one tree. Tap a name to open its branch.", alt: "The Characters page, a tree under Brahmā, Viṣṇu and Śiva" },
    ],
  },
  whole: {
    h2: "Whole texts, first verse to last.",
    body: "Most of us have met scripture in pieces: a line on a calendar, a verse at a wedding. Here the pieces are back in their places.",
    ref: "Praśna Upaniṣad 2.6",
  },
  wheel: { h2: "Turn the wheel", how: "Drag it, or use the arrows. Twelve of the forty-six are here.", prev: "Previous book", next: "Next book", of: "of" },
  list: {
    h2: "All forty-six",
    lead: "Finished in all three languages, and in the app from the first day: 3,686 verses. The number beside each name is how many it holds.",
    begin: "You don’t need to know any of these names to begin.",
    adding: "And the whole Rāmāyaṇa",
    addingBody: "All seven books of Vālmīki, 23,470 verses, in English so far. The Mahābhārata and the Devī Māhātmya are still being translated, and the app says plainly which parts are missing.",
    cta: "Email me at launch",
  },
  feel: { h2: "Or start from how you feel.", lead: "Pick one. Each opens a verse from the Gītā that has something to say about it.", group: "How do you feel?", ref: "Bhagavad Gītā" },
  card: { ask: "Send this verse to someone", title: "A verse to send", send: "Send the picture", save: "Save the picture", copy: "Copy the words", copied: "Copied", close: "Close", alt: "The verse and its meaning, written on a red ochre wall" },
  quiet: {
    h2: "Nothing else on the page.",
    body: "Open it, read, close it. Your place is kept on your phone and goes nowhere else.",
    three: ["No ads", "No tracking", "No account"],
  },
  drum: {
    h2: "Where the letters came from",
    body: "The story goes that Śiva, ending his dance, struck his drum fourteen times. Tradition hears in those strokes the fourteen lines of letters that open Pāṇini’s grammar.",
    ref: "Told in the Nandikeśvara Kāśikā, verse 1",
    strike: "Strike the drum",
    again: "Strike it again",
    count: "Stroke",
    done: "All fourteen. Pāṇini’s grammar begins here.",
  },
  source: {
    h2: "Where our words come from",
    body: [
      "Every text in Akshara says where its words come from, and every verse carries its number, so you can check us.",
      "The translations and notes are our own, written with the help of AI. No scholar has reviewed them yet.",
    ],
    report: "If you find a mistake, tell us and we will correct it.",
    subject: "A mistake in Akshara",
  },
  name: {
    sa: "अक्षरं ब्रह्म परमं",
    iast: "akṣaraṃ brahma paramaṃ",
    en: "Brahman is the imperishable, the highest.",
    ref: "Bhagavad Gītā 8.3",
    body: "Akṣara means “what does not perish”. It is also the ordinary word for a letter.",
  },
  stage: {
    h2: "How far along we are",
    steps: [
      { when: "Done", title: "46 texts, in three languages", body: "Each verse with its note. And the whole Rāmāyaṇa in English.", state: "done" },
      { when: "Now", title: "A private test on iPhone", body: "Meanwhile we are translating the Mahābhārata.", state: "now" },
      { when: "February 2027", title: "The App Store", body: "Akshara opens to everyone with an iPhone.", state: "next" },
      { when: "After that", title: "The rest of the shelf", body: "The Mahābhārata, then book after book, the shortest first.", state: "next" },
    ],
  },
  launch: {
    h2: "Be there when it opens.",
    body: "One email on the day Akshara reaches the App Store. Nothing before it, nothing after.",
    platform: "iPhone only for now. On Android? Say so in the email, so we know how many of you are waiting.",
    alt: "The Akshara app on an iPhone, showing the verse for today",
  },
  notify: {
    button: "Email me at launch",
    write: "Write the email",
    shareAsk: "Know someone who would read this with you?",
    share: "Send them the page",
    shared: "Link copied",
    hint: "This opens your email app with the message written. Press send and you are on the list.",
    or: "Or write to",
    copy: "Copy the address",
    copied: "Copied",
    subject: "Tell me when Akshara opens",
    body: "Please tell me when Akshara is on the App Store.\n\nLanguage: English\nPhone: iPhone / Android (delete one)",
    email: "Your email",
    sending: "Sending…",
    fine: "One email, on launch day.",
    done: "Thank you. We will write once, on launch day.",
    error: "That did not go through. Write to us instead:",
  },
  footer: {
    note: "The source texts are ancient and belong to everyone. The translations, notes and design are ours. The trident was modelled after a Chola bronze in the Cleveland Museum of Art.",
    privacy: "Privacy",
    terms: "Terms and sources",
    contact: "Write to us",
    rights: "Akshara",
    top: "Back to the beginning",
    english: "",
  },
  notFound: { word: "नेति", title: "Not this", body: "The Upaniṣads say neti, “not this”, to clear away what a thing is not. Here it only means that this page is not part of the site.", back: "Back to the beginning" },
};

const hi: Copy = {
  meta: { title: "अक्षर — हिन्दू धर्मग्रन्थ, एक-एक श्लोक करके" },
  skip: "सीधे सामग्री पर जाएँ",
  word: "अक्षर",
  brand: "अक्षर",
  nav: { label: "इस पृष्ठ के तीन लोक", notify: "आते ही मुझे बताइए", home: "अक्षर, पृष्ठ का आरम्भ" },
  lang: "भाषा",
  size: { label: "अक्षरों का आकार", names: ["छोटा", "सामान्य", "बड़ा", "सबसे बड़ा"] },
  world: {
    red: { god: "", sa: "ब्रह्मा", act: "जो आरम्भ करते हैं" },
    white: { god: "", sa: "विष्णु", act: "जो थामे रखते हैं" },
    black: { god: "", sa: "शिव", act: "जो समेट लेते हैं" },
  },
  hero: {
    h1: ["गीता के श्लोक सबने सुने हैं।", "अब उन्हें स्वयं पढ़िए।"],
    sub: "अक्षर हिन्दू धर्मग्रन्थों का iPhone ऐप है, एक-एक श्लोक करके, सरल शब्दों में समझाया हुआ: 46 पूरे ग्रन्थ हिन्दी, English और தமிழ் में, और पूरी वाल्मीकि रामायण अंग्रेज़ी में। न संस्कृत आना ज़रूरी है, न पहले से कुछ पढ़ा होना।",
    cta: "आते ही मुझे बताइए",
    when: "फ़रवरी 2027 में App Store पर",
    hint: "नीचे चलिए, या सोने पर दीया घुमाइए",
  },
  colours: {
    say: "लाल, श्वेत और कृष्ण",
    ref: "श्वेताश्वतर उपनिषद् 4.5",
    note: "बाद के पाठकों ने ये तीन रंग तीन देवताओं को दिए: ब्रह्मा जो आरम्भ करते हैं, विष्णु जो थामे रखते हैं, शिव जो समेट लेते हैं। आगे यह पृष्ठ इन्हीं तीनों से होकर जाता है।",
  },
  verse: {
    ref: "भगवद्गीता 2.47",
    original: "पहले, श्लोक",
    say: "",
    meaning: "फिर उसका अर्थ",
    note: "फिर सरल शब्दों में एक टिप्पणी",
    noteLead: "हमारी अपनी टिप्पणी, AI की सहायता से लिखी हुई, उसके लिए जो यह श्लोक पहली बार पढ़ रहा है।",
  },
  phone: {
    h2: "ऐप के भीतर देखिए।",
    group: "ऐप के पृष्ठ",
    tour: [
      { name: "पढ़िए", line: "हर श्लोक वैसे ही खुलता है जैसे आपने अभी देखा: मूल, उसका अर्थ, और एक टिप्पणी। आप जहाँ रुके थे, वह जगह इसे याद रहती है।", alt: "iPhone पर अक्षर ऐप, भगवद्गीता 2.47 खुला हुआ" },
      { name: "रात में", line: "कमरे के साथ पृष्ठ भी गहरा हो जाता है, और श्लोक आराम से पढ़ा जाता है।", alt: "वही पृष्ठ रात के रंगों में, भगवद्गीता 2.20" },
      { name: "हर सुबह", line: "दिन आरम्भ करने के लिए एक श्लोक। या बताइए कि मन कैसा है, और उसके लिए एक पाइए।", alt: "आज का पृष्ठ, अभिवादन और आज का श्लोक" },
      { name: "पात्र", line: "देवता, ऋषि और उनके परिवार, एक ही वृक्ष पर। किसी नाम को छूइए, उसकी शाखा खुल जाएगी।", alt: "पात्र का पृष्ठ, ब्रह्मा, विष्णु और शिव के नीचे एक वृक्ष" },
    ],
  },
  whole: {
    h2: "पूरे ग्रन्थ, पहले श्लोक से अन्तिम तक।",
    body: "हममें से अधिकतर ने शास्त्र टुकड़ों में सुने हैं: कैलेण्डर पर एक पंक्ति, विवाह में एक मन्त्र। यहाँ हर टुकड़ा अपनी जगह पर है।",
    ref: "प्रश्न उपनिषद् 2.6",
  },
  wheel: { h2: "चक्र घुमाइए", how: "इसे खींचिए, या तीर दबाइए। छियालीस में से बारह यहाँ हैं।", prev: "पिछला ग्रन्थ", next: "अगला ग्रन्थ", of: "/" },
  list: {
    h2: "सभी छियालीस",
    lead: "तीनों भाषाओं में पूरे, और पहले दिन से ऐप में: 3,686 श्लोक। हर नाम के सामने उसके श्लोकों की गिनती है।",
    begin: "आरम्भ करने के लिए इनमें से एक भी नाम जानना ज़रूरी नहीं।",
    adding: "और पूरी रामायण",
    addingBody: "वाल्मीकि के सातों काण्ड, 23,470 श्लोक, अभी केवल अंग्रेज़ी में। महाभारत और देवीमाहात्म्य का अनुवाद चल रहा है, और ऐप साफ़ बताता है कि कौन-सा भाग अभी नहीं है।",
    cta: "आते ही मुझे बताइए",
  },
  feel: { h2: "या अपने मन से आरम्भ कीजिए।", lead: "एक चुनिए। हर भाव के लिए गीता का एक श्लोक खुलता है।", group: "आपका मन कैसा है?", ref: "भगवद्गीता" },
  card: { ask: "यह श्लोक किसी को भेजिए", title: "भेजने के लिए एक श्लोक", send: "चित्र भेजिए", save: "चित्र सहेजिए", copy: "शब्द कॉपी कीजिए", copied: "कॉपी हो गया", close: "बन्द कीजिए", alt: "गेरू की दीवार पर लिखा श्लोक और उसका अर्थ" },
  quiet: {
    h2: "पृष्ठ पर और कुछ नहीं।",
    body: "खोलिए, पढ़िए, बन्द कीजिए। आप कहाँ तक पहुँचे, यह आपके फ़ोन में ही रहता है।",
    three: ["विज्ञापन नहीं", "ट्रैकिंग नहीं", "खाता नहीं"],
  },
  drum: {
    h2: "अक्षर कहाँ से आए",
    body: "कथा है कि नृत्य के अन्त में शिव ने चौदह बार डमरू बजाया। परम्परा उन्हीं ध्वनियों में वे चौदह सूत्र सुनती है, जिनसे पाणिनि का व्याकरण आरम्भ होता है।",
    ref: "नन्दिकेश्वरकाशिका, पहला श्लोक",
    strike: "डमरू बजाइए",
    again: "फिर बजाइए",
    count: "ध्वनि",
    done: "चौदहों पूरे। पाणिनि का व्याकरण यहीं से आरम्भ होता है।",
  },
  source: {
    h2: "हमारे शब्द कहाँ से आते हैं",
    body: [
      "अक्षर का हर ग्रन्थ बताता है कि उसका पाठ कहाँ से आया। हर श्लोक पर उसकी संख्या है, ताकि आप मिलाकर देख सकें।",
      "अनुवाद और टिप्पणियाँ हमारी अपनी हैं, AI की सहायता से लिखी हुईं। अभी किसी विद्वान् ने इनकी समीक्षा नहीं की है।",
    ],
    report: "कोई भूल मिले तो बताइए, हम उसे सुधारेंगे।",
    subject: "अक्षर में एक भूल",
  },
  name: {
    sa: "अक्षरं ब्रह्म परमं",
    iast: "",
    en: "परम अक्षर ब्रह्म है।",
    ref: "भगवद्गीता 8.3",
    body: "अक्षर, यानी जिसका क्षय न हो। और वही शब्द, जिससे हम लिखते हैं।",
  },
  stage: {
    h2: "हम कहाँ तक पहुँचे",
    steps: [
      { when: "पूरा", title: "46 ग्रन्थ, तीन भाषाओं में", body: "हर श्लोक अपनी टिप्पणी के साथ। और पूरी रामायण अंग्रेज़ी में।", state: "done" },
      { when: "अभी", title: "iPhone पर निजी परीक्षण", body: "साथ-साथ महाभारत का अनुवाद चल रहा है।", state: "now" },
      { when: "फ़रवरी 2027", title: "App Store", body: "अक्षर हर iPhone के लिए खुलेगा।", state: "next" },
      { when: "उसके बाद", title: "बाक़ी ग्रन्थ", body: "महाभारत, फिर एक-एक करके बाक़ी सब, सबसे छोटा पहले।", state: "next" },
    ],
  },
  launch: {
    h2: "खुलने के दिन साथ रहिए।",
    body: "जिस दिन अक्षर App Store पर आएगा, उस दिन एक ईमेल। न पहले कुछ, न बाद में।",
    platform: "अभी केवल iPhone पर। Android पर हैं? ईमेल में लिख दीजिए, ताकि हमें पता रहे कि कितने लोग प्रतीक्षा में हैं।",
    alt: "iPhone पर अक्षर ऐप, आज का श्लोक दिखाता हुआ",
  },
  notify: {
    button: "आते ही मुझे बताइए",
    write: "ईमेल लिखिए",
    shareAsk: "कोई है, जो यह आपके साथ पढ़े?",
    share: "उन्हें यह पृष्ठ भेजिए",
    shared: "लिंक कॉपी हो गया",
    hint: "इससे आपका ईमेल ऐप खुलेगा, संदेश लिखा हुआ मिलेगा। बस भेज दीजिए।",
    or: "या यहाँ लिखिए",
    copy: "पता कॉपी करें",
    copied: "कॉपी हो गया",
    subject: "अक्षर खुलने पर बताइए",
    body: "कृपया बताइए जब अक्षर App Store पर आए।\n\nभाषा: हिन्दी\nफ़ोन: iPhone / Android (एक मिटा दीजिए)",
    email: "आपका ईमेल",
    sending: "भेजा जा रहा है…",
    fine: "एक ईमेल, खुलने के दिन।",
    done: "धन्यवाद। खुलने के दिन हम एक बार लिखेंगे।",
    error: "यह नहीं भेजा जा सका। हमें सीधे लिखिए:",
  },
  footer: {
    note: "मूल ग्रन्थ प्राचीन हैं और सबके हैं। अनुवाद, टिप्पणियाँ और रचना हमारी है। त्रिशूल क्लीवलैण्ड म्यूज़ियम ऑफ़ आर्ट की एक चोलकालीन कांस्य कृति को देखकर बनाया गया है।",
    privacy: "निजता",
    terms: "शर्तें और स्रोत",
    contact: "हमें लिखिए",
    rights: "अक्षर",
    top: "आरम्भ पर लौटें",
    english: "(अंग्रेज़ी में)",
  },
  notFound: { word: "नेति", title: "यह नहीं", body: "उपनिषद् ‘नेति’ कहकर वह सब हटाते हैं जो सत्य नहीं है। यहाँ इसका अर्थ बस इतना है कि यह पृष्ठ इस साइट पर नहीं है।", back: "आरम्भ पर लौटें" },
};

const ta: Copy = {
  meta: { title: "அக்ஷரா — இந்து சமய நூல்கள், ஒவ்வொரு சுலோகமாக" },
  skip: "உள்ளடக்கத்துக்குச் செல்ல",
  word: "அக்ஷர",
  brand: "அக்ஷரா",
  nav: { label: "இப்பக்கத்தின் மூன்று உலகங்கள்", notify: "வந்ததும் தெரிவியுங்கள்", home: "அக்ஷரா, பக்கத்தின் தொடக்கம்" },
  lang: "மொழி",
  size: { label: "எழுத்து அளவு", names: ["சிறியது", "இயல்பு", "பெரியது", "மிகப் பெரியது"] },
  world: {
    red: { god: "", sa: "பிரம்மா", act: "படைப்பவர்" },
    white: { god: "", sa: "விஷ்ணு", act: "காப்பவர்" },
    black: { god: "", sa: "சிவன்", act: "ஒடுக்குபவர்" },
  },
  hero: {
    h1: ["கீதையைக் கேட்டிருக்கிறோம்.", "இனி பொருளோடு படிப்போம்."],
    sub: "அக்ஷரா, இந்து சமய நூல்களுக்கான iPhone செயலி; ஒவ்வொரு சுலோகமாக, எளிய விளக்கத்துடன். தமிழ், English, हिन्दी மூன்றிலும் 46 முழுமையான நூல்கள்; ஆங்கிலத்தில் முழு ராமாயணம். சமஸ்கிருதம் தெரிந்திருக்க வேண்டாம்; முன்பு படித்திருக்கவும் வேண்டாம்.",
    cta: "வந்ததும் தெரிவியுங்கள்",
    when: "பிப்ரவரி 2027-இல் App Store-இல்",
    hint: "கீழே செல்லுங்கள், அல்லது பொன் மீது விளக்கை நகர்த்துங்கள்",
  },
  colours: {
    say: "சிவப்பு, வெண்மை, கருப்பு",
    ref: "ஶ்வேதாஶ்வதர உபநிடதம் 4.5",
    note: "பின்வந்தோர் இம்மூன்று நிறங்களையும் மூன்று தெய்வங்களுக்குத் தந்தனர்: படைக்கும் பிரம்மா, காக்கும் விஷ்ணு, ஒடுக்கும் சிவன். இப்பக்கம் அம்மூவரையும் கடந்து செல்கிறது.",
  },
  verse: {
    ref: "பகவத் கீதை 2.47",
    original: "முதலில், சுலோகம்",
    say: "",
    meaning: "பிறகு, அதன் பொருள்",
    note: "பிறகு, எளிய சொற்களில் ஒரு குறிப்பு",
    noteLead: "எங்கள் குறிப்பு, AI உதவியுடன் எழுதியது; இந்தச் சுலோகத்தை முதன்முறை படிப்பவருக்காக.",
  },
  phone: {
    h2: "செயலியின் உள்ளே பாருங்கள்.",
    group: "செயலியின் பக்கங்கள்",
    tour: [
      { name: "படிக்க", line: "நீங்கள் இப்போது பார்த்தது போலவே ஒவ்வொரு சுலோகமும் திறக்கும்: மூலம், அதன் பொருள், ஒரு குறிப்பு. நீங்கள் நிறுத்திய இடம் நினைவில் இருக்கும்.", alt: "iPhone-இல் அக்ஷரா செயலி, பகவத் கீதை 2.47 திறந்த நிலையில்" },
      { name: "இரவில்", line: "அறையோடு பக்கமும் இருளும்; சுலோகம் கண்ணுக்கு இதமாகத் தெரியும்.", alt: "அதே பக்கம் இரவு நிறங்களில், பகவத் கீதை 2.20" },
      { name: "காலையில்", line: "நாளைத் தொடங்க ஒரு சுலோகம். அல்லது உங்கள் மனநிலையைச் சொல்லுங்கள்; அதற்கான ஒன்று கிடைக்கும்.", alt: "இன்று பக்கம், வணக்கமும் இன்றைய சுலோகமும்" },
      { name: "யார் யார்", line: "தேவர்கள், முனிவர்கள், அவர்களின் குடும்பங்கள், ஒரே மரத்தில். ஒரு பெயரைத் தொட்டால் அதன் கிளை விரியும்.", alt: "பாத்திரங்கள் பக்கம், பிரம்மா, விஷ்ணு, சிவன் கீழ் ஒரு மரம்" },
    ],
  },
  whole: {
    h2: "முழு நூல்கள், முதல் சுலோகம் முதல் கடைசி வரை.",
    body: "நம்மில் பலர் இந்நூல்களைத் துண்டு துண்டாகவே கேட்டிருக்கிறோம்: நாட்காட்டியில் ஒரு வரி, திருமணத்தில் ஒரு மந்திரம். இங்கே ஒவ்வொன்றும் அதன் இடத்தில் இருக்கிறது.",
    ref: "பிரஶ்ந உபநிடதம் 2.6",
  },
  wheel: { h2: "சக்கரத்தைச் சுழற்றுங்கள்", how: "இழுத்துச் சுழற்றுங்கள், அல்லது அம்புக்குறிகளை அழுத்துங்கள். நாற்பத்தாறில் பன்னிரண்டு இங்கே.", prev: "முந்தைய நூல்", next: "அடுத்த நூல்", of: "/" },
  list: {
    h2: "நாற்பத்தாறும்",
    lead: "மூன்று மொழிகளிலும் முழுமையானவை, முதல் நாளிலிருந்தே செயலியில்: 3,686 சுலோகங்கள். ஒவ்வொரு பெயருக்கும் எதிரே அதன் சுலோகங்களின் எண்ணிக்கை உள்ளது.",
    begin: "தொடங்குவதற்கு இந்தப் பெயர்களில் எதுவும் தெரிந்திருக்க வேண்டியதில்லை.",
    adding: "முழு ராமாயணமும்",
    addingBody: "வால்மீகியின் ஏழு காண்டங்களும், 23,470 சுலோகங்கள், தற்போது ஆங்கிலத்தில் மட்டும். மகாபாரதமும் தேவி மாகாத்மியமும் இன்னும் மொழிபெயர்க்கப்படுகின்றன; எந்தப் பகுதி இன்னும் இல்லை என்பதைச் செயலி தெளிவாகச் சொல்கிறது.",
    cta: "வந்ததும் தெரிவியுங்கள்",
  },
  feel: { h2: "அல்லது உங்கள் மனநிலையிலிருந்து தொடங்குங்கள்.", lead: "ஒன்றைத் தேர்ந்தெடுங்கள். அதற்கேற்ற கீதைச் சுலோகம் திறக்கும்.", group: "உங்கள் மனநிலை என்ன?", ref: "பகவத் கீதை" },
  card: { ask: "இந்தச் சுலோகத்தை ஒருவருக்கு அனுப்புங்கள்", title: "அனுப்ப ஒரு சுலோகம்", send: "படத்தை அனுப்புங்கள்", save: "படத்தைச் சேமியுங்கள்", copy: "சொற்களை நகலெடுங்கள்", copied: "நகலெடுக்கப்பட்டது", close: "மூடுங்கள்", alt: "காவிச் சுவரில் எழுதிய சுலோகமும் அதன் பொருளும்" },
  quiet: {
    h2: "பக்கத்தில் வேறெதுவும் இல்லை.",
    body: "திறங்கள், படியுங்கள், மூடுங்கள். நீங்கள் படித்த இடம் உங்கள் கைபேசியிலேயே இருக்கும்; வேறெங்கும் செல்லாது.",
    three: ["விளம்பரம் இல்லை", "கண்காணிப்பு இல்லை", "கணக்கு தேவையில்லை"],
  },
  drum: {
    h2: "எழுத்துகள் எங்கிருந்து வந்தன",
    body: "நடனத்தின் முடிவில் சிவன் பதினான்கு முறை உடுக்கையை ஒலித்தார் என்பது கதை. பாணினியின் இலக்கணத்தைத் தொடங்கும் பதினான்கு எழுத்துச் சூத்திரங்களை மரபு அந்த ஒலிகளில் கேட்கிறது.",
    ref: "நந்திகேஶ்வர காஶிகா, முதல் சுலோகம்",
    strike: "உடுக்கையை ஒலியுங்கள்",
    again: "மீண்டும் ஒலியுங்கள்",
    count: "ஒலி",
    done: "பதினான்கும் முடிந்தன. பாணினியின் இலக்கணம் இங்கே தொடங்குகிறது.",
  },
  source: {
    h2: "எங்கள் சொற்கள் எங்கிருந்து வருகின்றன",
    body: [
      "அக்ஷராவின் ஒவ்வொரு நூலும் தன் மூலம் எங்கிருந்து வந்தது என்பதைச் சொல்கிறது. ஒவ்வொரு சுலோகத்துக்கும் அதன் எண் உண்டு; நீங்களே ஒப்பிட்டுப் பார்க்கலாம்.",
      "மொழிபெயர்ப்புகளும் குறிப்புகளும் எங்களுடையவை, AI உதவியுடன் எழுதப்பட்டவை. எந்த அறிஞரும் இன்னும் சரிபார்க்கவில்லை.",
    ],
    report: "பிழை கண்டால் சொல்லுங்கள்; திருத்துகிறோம்.",
    subject: "அக்ஷராவில் ஒரு பிழை",
  },
  name: {
    sa: "அக்ஷரம் ப்³ரஹ்ம பரமம்",
    iast: "",
    en: "மேலான அழியாததே பிரம்மம்.",
    ref: "பகவத் கீதை 8.3",
    body: "அக்ஷர என்றால் அழியாதது. எழுத்து என்பதற்கும் அதே சொல்தான்.",
  },
  stage: {
    h2: "இப்போது எங்கே இருக்கிறோம்",
    steps: [
      { when: "முடிந்தது", title: "46 நூல்கள், மூன்று மொழிகளில்", body: "ஒவ்வொரு சுலோகமும் அதன் குறிப்புடன். ஆங்கிலத்தில் முழு ராமாயணமும்.", state: "done" },
      { when: "இப்போது", title: "iPhone-இல் தனிப்பட்ட சோதனை", body: "கூடவே மகாபாரதம் மொழிபெயர்க்கப்படுகிறது.", state: "now" },
      { when: "பிப்ரவரி 2027", title: "App Store", body: "iPhone வைத்திருக்கும் அனைவருக்கும் அக்ஷரா திறக்கும்.", state: "next" },
      { when: "அதன் பிறகு", title: "மீதி நூல்கள்", body: "மகாபாரதம், பிறகு ஒவ்வொன்றாக மற்றவை, மிகச் சிறியது முதலில்.", state: "next" },
    ],
  },
  launch: {
    h2: "திறக்கும் நாளில் உடனிருங்கள்.",
    body: "அக்ஷரா App Store-இல் வரும் நாளில் ஒரு மின்னஞ்சல். முன்னும் இல்லை, பின்னும் இல்லை.",
    platform: "இப்போதைக்கு iPhone மட்டும். Android பயன்படுத்துகிறீர்களா? மின்னஞ்சலில் குறிப்பிடுங்கள்; எத்தனை பேர் காத்திருக்கிறீர்கள் என்று எங்களுக்குத் தெரியும்.",
    alt: "iPhone-இல் அக்ஷரா செயலி, இன்றைய சுலோகத்துடன்",
  },
  notify: {
    button: "வந்ததும் தெரிவியுங்கள்",
    write: "மின்னஞ்சல் எழுதுங்கள்",
    shareAsk: "இதை உங்களுடன் படிக்கக்கூடியவர் யாராவது உண்டா?",
    share: "இந்தப் பக்கத்தை அனுப்புங்கள்",
    shared: "இணைப்பு நகலெடுக்கப்பட்டது",
    hint: "உங்கள் மின்னஞ்சல் செயலி, செய்தி எழுதப்பட்ட நிலையில் திறக்கும். அனுப்பினால் போதும்.",
    or: "அல்லது எழுதுங்கள்",
    copy: "முகவரியை நகலெடு",
    copied: "நகலெடுக்கப்பட்டது",
    subject: "அக்ஷரா திறந்ததும் தெரிவியுங்கள்",
    body: "அக்ஷரா App Store-இல் வந்ததும் எனக்குத் தெரிவியுங்கள்.\n\nமொழி: தமிழ்\nகைபேசி: iPhone / Android (ஒன்றை நீக்குங்கள்)",
    email: "உங்கள் மின்னஞ்சல்",
    sending: "அனுப்பப்படுகிறது…",
    fine: "ஒரே ஒரு மின்னஞ்சல், திறக்கும் நாளில்.",
    done: "நன்றி. திறக்கும் நாளில் ஒருமுறை எழுதுவோம்.",
    error: "அனுப்ப முடியவில்லை. எங்களுக்கு நேராக எழுதுங்கள்:",
  },
  footer: {
    note: "மூல நூல்கள் பழமையானவை, அனைவருக்கும் உரியவை. மொழிபெயர்ப்பும் குறிப்புகளும் வடிவமைப்பும் எங்களுடையவை. திரிசூலம், கிளீவ்லாந்து கலை அருங்காட்சியகத்தின் ஒரு சோழர் காலச் செப்புத் திருமேனியைப் பார்த்து உருவாக்கப்பட்டது.",
    privacy: "தனியுரிமை",
    terms: "விதிகளும் மூலங்களும்",
    contact: "எங்களுக்கு எழுதுங்கள்",
    rights: "அக்ஷரா",
    top: "தொடக்கத்துக்குத் திரும்ப",
    english: "(ஆங்கிலத்தில்)",
  },
  notFound: { word: "நேதி", title: "இது அல்ல", body: "ஒன்று எது அல்ல என்பதை நீக்க உபநிடதங்கள் ‘நேதி’ என்கின்றன. இங்கே, இப்பக்கம் இத்தளத்தில் இல்லை என்பதே பொருள்.", back: "தொடக்கத்துக்குத் திரும்ப" },
};

export const COPY: Record<Locale, Copy> = { en, hi, ta };
