/** The fourteen sūtras. The last sound of each is only a marker, as in Pāṇini. */
export const SUTRAS: { sa: string[]; end: string; iast: string; ta: string[]; endTa: string }[] = [
  { sa: ["अ", "इ", "उ"], end: "ण्", iast: "a i u ṇ", ta: ["அ", "இ", "உ"], endTa: "ண்" },
  { sa: ["ऋ", "ऌ"], end: "क्", iast: "ṛ ḷ k", ta: ["ரு", "லு"], endTa: "க்" },
  { sa: ["ए", "ओ"], end: "ङ्", iast: "e o ṅ", ta: ["ஏ", "ஓ"], endTa: "ங்" },
  { sa: ["ऐ", "औ"], end: "च्", iast: "ai au c", ta: ["ஐ", "ஔ"], endTa: "ச்" },
  { sa: ["ह", "य", "व", "र"], end: "ट्", iast: "ha ya va ra ṭ", ta: ["ஹ", "ய", "வ", "ர"], endTa: "ட்" },
  { sa: ["ल"], end: "ण्", iast: "la ṇ", ta: ["ல"], endTa: "ண்" },
  { sa: ["ञ", "म", "ङ", "ण", "न"], end: "म्", iast: "ña ma ṅa ṇa na m", ta: ["ஞ", "ம", "ங", "ண", "ந"], endTa: "ம்" },
  { sa: ["झ", "भ"], end: "ञ्", iast: "jha bha ñ", ta: ["ஜ²", "ப⁴"], endTa: "ஞ்" },
  { sa: ["घ", "ढ", "ध"], end: "ष्", iast: "gha ḍha dha ṣ", ta: ["க⁴", "ட⁴", "த⁴"], endTa: "ஷ்" },
  { sa: ["ज", "ब", "ग", "ड", "द"], end: "श्", iast: "ja ba ga ḍa da ś", ta: ["ஜ", "ப³", "க³", "ட³", "த³"], endTa: "ஶ்" },
  { sa: ["ख", "फ", "छ", "ठ", "थ", "च", "ट", "त"], end: "व्", iast: "kha pha cha ṭha tha ca ṭa ta v", ta: ["க²", "ப²", "ச²", "ட²", "த²", "ச", "ட", "த"], endTa: "வ்" },
  { sa: ["क", "प"], end: "य्", iast: "ka pa y", ta: ["க", "ப"], endTa: "ய்" },
  { sa: ["श", "ष", "स"], end: "र्", iast: "śa ṣa sa r", ta: ["ஶ", "ஷ", "ஸ"], endTa: "ர்" },
  { sa: ["ह"], end: "ल्", iast: "ha l", ta: ["ஹ"], endTa: "ல்" },
];
