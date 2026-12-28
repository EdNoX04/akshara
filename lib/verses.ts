/*
 * The verses the page quotes, exactly as the app has them
 * (akshara-ios/Akshara/Library/Texts and Reading/Feelings.swift).
 * `saTa` is the Sanskrit in Tamil letters, made by the app's own
 * SanskritScript.tamil, so the site and the app agree. Do not edit by hand:
 * change the app, then bring the change over.
 */

import type { Locale } from "./copy";

export type Verse = { sa: string; saTa: string; iast: string; en: string; hi: string; ta: string };

/** The Sanskrit in the reader's own script. */
export const inScript = (v: Verse, l: Locale) => (l === "ta" ? v.saTa : v.sa);

/** Bhagavad Gītā 2.47, the verse the lotus opens on and the phone shows. */
export const GITA_2_47: Verse & { note: Record<Locale, string> } = {
  sa: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥",
  saTa: "கர்மண்யேவாதி⁴காரஸ்தே மா ப²லேஷு கதா³சந ।\nமா கர்மப²லஹேதுர்பூ⁴ர்மா தே ஸங்கோ³(அ)ஸ்த்வகர்மணி ॥",
  iast: "karmaṇy evādhikāras te mā phaleṣu kadācana\nmā karmaphalahetur bhūr mā te saṅgo 'stv akarmaṇi",
  en: "Your right is to the work alone, never to its fruits.\nDo not let the fruit be your motive — and do not let yourself cling to doing nothing.",
  hi: "तुम्हारा अधिकार केवल कर्म पर है, उसके फलों पर कभी नहीं।\nकर्मफल को अपना हेतु मत बनाओ — और अकर्म में भी तुम्हारी आसक्ति न हो।",
  ta: "செயலில் மட்டுமே உனக்கு உரிமை; அதன் பயன்களில் ஒருபோதும் இல்லை.\nபயனை உன் நோக்கமாக்காதே — செயலின்மையிலும் பற்று கொள்ளாதே.",
  note: { en: "The most quoted verse in the Gītā, and the most often half-quoted. Its last clause matters as much as its first: not grasping at results is not permission to stop acting.", hi: "गीता का सबसे अधिक उद्धृत श्लोक, और सबसे अधिक आधा उद्धृत भी। इसका अन्तिम चरण पहले जितना ही महत्त्वपूर्ण है: फल को न पकड़ना कर्म छोड़ने की अनुमति नहीं है।", ta: "கீதையில் மிக அதிகம் மேற்கோள் காட்டப்படும் சுலோகம்; மிக அதிகம் பாதியாக மேற்கோள் காட்டப்படுவதும் இதுவே. இறுதிப் பகுதி முதலாவதைப் போலவே முக்கியம்: பயனைப் பற்றாமை செயலை நிறுத்துவதற்கான அனுமதி அல்ல." },
};

/** Śvetāśvatara Upaniṣad 4.5, its first half. */
export const SHVET_4_5: Verse = {
  sa: "अजामेकां लोहितशुक्लकृष्णां बह्वीः प्रजाः सृजमानां सरूपाः ।",
  saTa: "அஜாமேகாம் லோஹிதஶுக்லக்ருஷ்ணாம் ப³ஹ்வீ: ப்ரஜா: ஸ்ருஜமாநாம் ஸரூபா: ।",
  iast: "ajām ekāṃ lohitaśuklakṛṣṇāṃ bahvīḥ prajāḥ sṛjamānāṃ sarūpāḥ",
  en: "She is one and unborn, red, white and black, and brings forth many beings like herself.",
  hi: "एक अजा है, लाल, श्वेत और कृष्ण, जो अपने ही जैसी बहुत प्रजा उत्पन्न करती है।",
  ta: "பிறவாதவள், ஒருத்தியே; சிவப்பு, வெண்மை, கருப்பு நிறத்தவள்; தன்னைப் போன்ற பல உயிர்களைப் படைப்பவள்.",
};

/** Praśna Upaniṣad 2.6. */
export const PRASHNA_2_6: Verse = {
  sa: "अरा इव रथनाभौ प्राणे सर्वं प्रतिष्ठितम् ।\nऋचो यजूंषि सामानि यज्ञः क्षत्रं ब्रह्म च ॥",
  saTa: "அரா இவ ரத²நாபௌ⁴ ப்ராணே ஸர்வம் ப்ரதிஷ்டி²தம் ।\nருசோ யஜூம்ஷி ஸாமாநி யஜ்ஞ: க்ஷத்ரம் ப்³ரஹ்ம ச ॥",
  iast: "arā iva rathanābhau prāṇe sarvaṃ pratiṣṭhitam\nṛco yajūṃṣi sāmāni yajñaḥ kṣatraṃ brahma ca",
  en: "Like spokes in the hub of a chariot wheel, all is set in breath:\nthe verses, the formulas, the chants, sacrifice, the warrior's power and the priest's.",
  hi: "रथ की नाभि में अरों की तरह, सब प्राण में स्थित है:\nऋचाएँ, यजुष्, साम, यज्ञ, क्षत्र और ब्रह्म।",
  ta: "தேர்க் குடத்தில் ஆரங்கள் போல், அனைத்தும் மூச்சில் நிலைத்துள்ளது:\nரிக்குகள், யஜுஸ்கள், சாமங்கள், வேள்வி, க்ஷத்திரமும் பிரம்மமும்.",
};

export type Feeling = { id: string; word: string; wordTa: string; name: Record<Locale, string>; ref: string; why: Record<Locale, string>; verse: Verse };

/** Six of the app's fifteen feelings, one verse from each. */
export const FEELINGS: Feeling[] = [
  {
    id: "anxious",
    word: "चिन्ता",
    wordTa: "சிந்தா",
    name: { en: "Anxious", hi: "चिन्तित", ta: "பதற்றம்" },
    ref: "2.14",
    why: { en: "Cold and heat, pleasure and pain. They come, and they go. This feeling is one of the things that goes.", hi: "ठण्ड और गर्मी, सुख और दुःख। वे आते हैं, और जाते हैं। यह भावना भी जाने वाली चीज़ों में से है।", ta: "குளிரும் வெப்பமும், இன்பமும் துன்பமும். வரும், போகும். இந்த உணர்வும் போவனவற்றில் ஒன்று." },
    verse: {
      sa: "मात्रास्पर्शास्तु कौन्तेय शीतोष्णसुखदुःखदाः ।\nआगमापायिनोऽनित्यास्तांस्तितिक्षस्व भारत ॥",
      saTa: "மாத்ராஸ்பர்ஶாஸ்து கௌந்தேய ஶீதோஷ்ணஸுக²து³:க²தா³: ।\nஆக³மாபாயிநோ(அ)நித்யாஸ்தாம்ஸ்திதிக்ஷஸ்வ பா⁴ரத ॥",
      iast: "mātrāsparśās tu kaunteya śītoṣṇasukhaduḥkhadāḥ\nāgamāpāyino 'nityās tāṃs titikṣasva bhārata",
      en: "The touches of the senses, son of Kuntī, bring cold and heat, pleasure and pain.\nThey come and they go; they do not last. Bear them, Bhārata.",
      hi: "हे कौन्तेय, इन्द्रियों के विषय-स्पर्श ही सर्दी-गर्मी और सुख-दुःख देने वाले हैं।\nवे आते-जाते हैं, अनित्य हैं। हे भारत, उन्हें सहन करो।",
      ta: "குந்தியின் மகனே, புலன்களின் தொடுகைகளே குளிரையும் வெப்பத்தையும், இன்பத்தையும் துன்பத்தையும் தருகின்றன.\nஅவை வந்து போகின்றன; நிலையற்றவை. பாரதா, அவற்றைப் பொறுத்துக்கொள்.",
    },
  },
  {
    id: "lonely",
    word: "एकाकी",
    wordTa: "ஏகாகீ",
    name: { en: "Lonely", hi: "अकेला", ta: "தனிமை" },
    ref: "6.30",
    why: { en: "The promise runs both ways: I am never lost to you, and you are never lost to me. Even on the days you can't feel it.", hi: "वचन दोनों ओर से है: मैं तुमसे कभी नहीं खोता, और तुम मुझसे कभी नहीं खोते। उन दिनों भी जब यह महसूस न हो।", ta: "வாக்கு இருபுறமும்: நான் உன்னிடமிருந்து தொலைவதில்லை, நீ என்னிடமிருந்து தொலைவதில்லை. உணர இயலாத நாட்களிலும்." },
    verse: {
      sa: "यो मां पश्यति सर्वत्र सर्वं च मयि पश्यति ।\nतस्याहं न प्रणश्यामि स च मे न प्रणश्यति ॥",
      saTa: "யோ மாம் பஶ்யதி ஸர்வத்ர ஸர்வம் ச மயி பஶ்யதி ।\nதஸ்யாஹம் ந ப்ரணஶ்யாமி ஸ ச மே ந ப்ரணஶ்யதி ॥",
      iast: "yo māṃ paśyati sarvatra sarvaṃ ca mayi paśyati\ntasyāhaṃ na praṇaśyāmi sa ca me na praṇaśyati",
      en: "Whoever sees me everywhere and sees everything in me —\nI am never lost to that one, and that one is never lost to me.",
      hi: "जो मुझे सर्वत्र देखता है और सब कुछ मुझमें देखता है —\nउसके लिए मैं ओझल नहीं होता, और वह मेरे लिए ओझल नहीं होता।",
      ta: "என்னை எங்கும் காண்பவனும், அனைத்தையும் என்னில் காண்பவனும் —\nஅவனுக்கு நான் மறைவதில்லை; அவன் எனக்கு மறைவதில்லை.",
    },
  },
  {
    id: "lost",
    word: "दिग्भ्रान्त",
    wordTa: "திக்ப்ராந்த",
    name: { en: "Lost", hi: "भटका हुआ", ta: "வழி தெரியாமல்" },
    ref: "6.40",
    why: { en: "Arjuna asks what becomes of someone who tries and falls short. This is the answer, and it may be the tenderest line in the book: *dear friend*.", hi: "अर्जुन पूछते हैं कि जो प्रयास करके चूक जाए उसका क्या होता है। यह उत्तर है, और शायद पुस्तक की सबसे कोमल पंक्ति: *प्रिय मित्र*।", ta: "முயன்று தவறியவருக்கு என்ன ஆகும் என்று அர்ஜுனன் கேட்கிறான். இதுவே பதில்; நூலின் மிகக் கனிவான வரியாக இருக்கலாம்: *அன்பு நண்பா*." },
    verse: {
      sa: "पार्थ नैवेह नामुत्र विनाशस्तस्य विद्यते ।\nन हि कल्याणकृत्कश्चिद्दुर्गतिं तात गच्छति ॥",
      saTa: "பார்த² நைவேஹ நாமுத்ர விநாஶஸ்தஸ்ய வித்³யதே ।\nந ஹி கல்யாணக்ருத்கஶ்சித்³து³ர்க³திம் தாத க³ச்ச²தி ॥",
      iast: "pārtha naiveha nāmutra vināśas tasya vidyate\nna hi kalyāṇakṛt kaścid durgatiṃ tāta gacchati",
      en: "Son of Pṛthā, there is no ruin for such a one, here or hereafter.\nFor no one who does good, dear friend, comes to a bad end.",
      hi: "हे पार्थ, उसका न यहाँ विनाश है, न परलोक में।\nक्योंकि हे तात, शुभ कर्म करने वाला कोई दुर्गति को नहीं जाता।",
      ta: "பார்த்தா, அவனுக்கு இங்கும் அழிவில்லை, மறுவுலகிலும் இல்லை.\nஅன்பனே, நன்மை செய்யும் எவரும் தீய முடிவை அடைவதில்லை.",
    },
  },
  {
    id: "grieving",
    word: "शोक",
    wordTa: "ஶோக",
    name: { en: "Grieving", hi: "शोक में", ta: "துயரத்தில்" },
    ref: "2.20",
    why: { en: "For whoever you've lost. The claim is that what they really were was not killed when the body died. You're still allowed to miss them.", hi: "जिसे आपने खोया उसके लिए। दावा यह है कि वे वास्तव में जो थे वह शरीर के साथ नहीं मरा। फिर भी उन्हें याद करना आपका अधिकार है।", ta: "நீங்கள் இழந்தவருக்காக. கூற்று: அவர் உண்மையில் எதுவோ அது உடலுடன் கொல்லப்படவில்லை. அவரை நினைத்து ஏங்க உங்களுக்கு உரிமை உண்டு." },
    verse: {
      sa: "न जायते म्रियते वा कदाचिन्नायं भूत्वा भविता वा न भूयः ।\nअजो नित्यः शाश्वतोऽयं पुराणो न हन्यते हन्यमाने शरीरे ॥",
      saTa: "ந ஜாயதே ம்ரியதே வா கதா³சிந்நாயம் பூ⁴த்வா ப⁴விதா வா ந பூ⁴ய: ।\nஅஜோ நித்ய: ஶாஶ்வதோ(அ)யம் புராணோ ந ஹந்யதே ஹந்யமாநே ஶரீரே ॥",
      iast: "na jāyate mriyate vā kadācin nāyaṃ bhūtvā bhavitā vā na bhūyaḥ\najo nityaḥ śāśvato 'yaṃ purāṇo na hanyate hanyamāne śarīre",
      en: "It is never born, and it never dies. It did not come to be, and it will not cease to be.\nUnborn, eternal, everlasting, ancient — it is not killed when the body is killed.",
      hi: "यह न कभी जन्मता है, न मरता है; न यह होकर फिर न होने वाला है।\nयह अजन्मा, नित्य, शाश्वत, पुरातन है — शरीर के मारे जाने पर भी यह नहीं मारा जाता।",
      ta: "இது ஒருபோதும் பிறப்பதில்லை, இறப்பதில்லை; தோன்றி மறைவதுமில்லை.\nபிறவாதது, நித்தியமானது, என்றுமுள்ளது, தொன்மையானது — உடல் கொல்லப்படும்போதும் இது கொல்லப்படுவதில்லை.",
    },
  },
  {
    id: "burned-out",
    word: "श्रान्त",
    wordTa: "ஶ்ராந்த",
    name: { en: "Burned out", hi: "थका हुआ", ta: "சோர்ந்து" },
    ref: "6.17",
    why: { en: "Measured food, measured work, measured sleep. This, the verse says, is what ends sorrow. Not pushing harder.", hi: "सन्तुलित भोजन, सन्तुलित काम, सन्तुलित नींद। श्लोक कहता है कि यही दुःख मिटाता है। और ज़ोर लगाना नहीं।", ta: "அளவான உணவு, அளவான வேலை, அளவான உறக்கம். இதுவே துயரை முடிக்கிறது என்கிறது சுலோகம். மேலும் உழைப்பது அல்ல." },
    verse: {
      sa: "युक्ताहारविहारस्य युक्तचेष्टस्य कर्मसु ।\nयुक्तस्वप्नावबोधस्य योगो भवति दुःखहा ॥",
      saTa: "யுக்தாஹாரவிஹாரஸ்ய யுக்தசேஷ்டஸ்ய கர்மஸு ।\nயுக்தஸ்வப்நாவபோ³த⁴ஸ்ய யோகோ³ ப⁴வதி து³:க²ஹா ॥",
      iast: "yuktāhāravihārasya yuktaceṣṭasya karmasu\nyuktasvapnāvabodhasya yogo bhavati duḥkhahā",
      en: "For one who is measured in food and recreation, measured in effort at work,\nmeasured in sleep and waking, yoga becomes the destroyer of sorrow.",
      hi: "जिसका आहार-विहार सन्तुलित है, कर्मों में चेष्टा सन्तुलित है,\nजिसका सोना और जागना सन्तुलित है, उसके लिए योग दुःख का नाशक होता है।",
      ta: "உணவிலும் ஓய்விலும் அளவாக, செயல்களில் முயற்சியில் அளவாக,\nஉறக்கத்திலும் விழிப்பிலும் அளவாக இருப்பவனுக்கு யோகம் துயரை அழிப்பதாகிறது.",
    },
  },
  {
    id: "angry",
    word: "क्रोध",
    wordTa: "க்ரோத",
    name: { en: "Angry", hi: "गुस्से में", ta: "கோபம்" },
    ref: "5.23",
    why: { en: "Not someone who never feels the surge. Someone who can bear it before it decides for them. And that person, it says, is happy.", hi: "वह नहीं जिसे यह उफान कभी न आए। वह जो इसे सह सके, इससे पहले कि यह उसके लिए निर्णय ले। और वही, यह कहता है, सुखी है।", ta: "இந்த எழுச்சியை ஒருபோதும் உணராதவர் அல்ல. அது தமக்காக முடிவெடுக்கும் முன் தாங்கக்கூடியவர். அவரே மகிழ்ச்சியானவர் என்கிறது." },
    verse: {
      sa: "शक्नोतीहैव यः सोढुं प्राक्शरीरविमोक्षणात् ।\nकामक्रोधोद्भवं वेगं स युक्तः स सुखी नरः ॥",
      saTa: "ஶக்நோதீஹைவ ய: ஸோடு⁴ம் ப்ராக்ஶரீரவிமோக்ஷணாத் ।\nகாமக்ரோதோ⁴த்³ப⁴வம் வேக³ம் ஸ யுக்த: ஸ ஸுகீ² நர: ॥",
      iast: "śaknotīhaiva yaḥ soḍhuṃ prāk śarīravimokṣaṇāt\nkāmakrodhodbhavaṃ vegaṃ sa yuktaḥ sa sukhī naraḥ",
      en: "Whoever can bear, here, before leaving the body,\nthe surge that rises from desire and anger — that person is in yoga; that person is happy.",
      hi: "जो यहीं, शरीर छूटने से पहले,\nकाम और क्रोध से उठे वेग को सह सकता है — वही युक्त है, वही सुखी है।",
      ta: "உடலை விடுவதற்கு முன் இங்கேயே,\nஆசையிலும் சினத்திலும் எழும் வேகத்தைத் தாங்க முடிந்தவனே யோகத்திலிருப்பவன்; அவனே மகிழ்ச்சியானவன்.",
    },
  },
];
