import type { DocumentCategory, Language, NoteCategory, NrcCardType } from '../types/vault';

export const APP_ICON_URL = '/src/assets/images/sarywet_app_icon_1796455700357.jpg';

export const LANGUAGES: Array<{ code: Language; label: string; short: string; native: string }> = [
  { code: 'my', label: 'မြန်မာ', short: 'မြန်မာ', native: 'မြန်မာဘာသာ' },
  { code: 'en', label: 'English', short: 'EN', native: 'English' },
  { code: 'blk', label: 'ပအိုဝ်း', short: 'ပအိုဝ်း', native: 'ပအိုဝ်းဘာႏသာႏ' },
  { code: 'shn', label: 'တႆး (ရှမ်း)', short: 'တႆး', native: 'လိၵ်ႈတႆး (ရှမ်း)' },
];

export const VALID_LANGUAGES = new Set<Language>(['my', 'en', 'blk', 'shn']);

export function normalizeLanguage(raw: unknown): Language {
  if (typeof raw === 'string' && VALID_LANGUAGES.has(raw as Language)) {
    return raw as Language;
  }
  return 'my';
}

export function tr(
  lang: Language,
  dict: { my: string; en: string; blk?: string; shn?: string }
): string {
  if (lang === 'en') return dict.en;
  if (lang === 'blk') return dict.blk ?? dict.my;
  if (lang === 'shn') return dict.shn ?? dict.my;
  return dict.my;
}

export function getCategoryLabel(category: DocumentCategory, lang: Language): string {
  const map: Record<DocumentCategory, Record<Language, string>> = {
    nrc: { my: 'မှတ်ပုံတင်', en: 'NRC', blk: 'မတ်ပုံတင်', shn: 'မၢႆၾၢင်' },
    household: { my: 'အိမ်ထောင်စု', en: 'Household', blk: 'လမ်းသားစာႏရင်ꩻ', shn: 'ႁူဝ်ႁိူၼ်း' },
    passport: { my: 'ပတ်စ်ပို့', en: 'Passport', blk: 'ပတ်စ်ပို့', shn: 'ပတ်ႉသ်ပွတ်ႉ' },
    license: { my: 'လိုင်စင်', en: 'License', blk: 'လိုင်စင်', shn: 'ဝႂ်ၶပ်ႉ/လၢႆႇၸိၼ်ႇ' },
    certificate: { my: 'ထောက်ခံစာ', en: 'Certificate', blk: 'လိတ်ထောက်ခံႏ', shn: 'လိၵ်ႈၵမ်ႉထႅမ်' },
    other: { my: 'အခြား', en: 'Other', blk: 'အလင်', shn: 'တၢင်ႇဢၼ်' },
  };
  return map[category]?.[lang] ?? map.other[lang];
}

export function getNoteCategoryLabel(category: NoteCategory, lang: Language): string {
  const map: Record<NoteCategory, Record<Language, string>> = {
    personal: { my: 'ကိုယ်ရေး', en: 'Personal', blk: 'နမ်းရေꩻ', shn: 'သုၼ်ႇတူဝ်' },
    travel: { my: 'ခရီးသွား', en: 'Travel', blk: 'လွေꩻတဖူꩻ', shn: 'ဢွၵ်ႇၶၢဝ်းတၢင်း' },
    emergency: { my: 'အရေးပေါ်', en: 'Emergency', blk: 'အရေꩻပေါ်', shn: 'ၶိုၵ်ႉၶၢၵ်ႇ' },
    document: { my: 'စာရွက်', en: 'Document', blk: 'လိတ်လာႏ', shn: 'ၽိုၼ်လိၵ်ႈ' },
    other: { my: 'အခြား', en: 'Other', blk: 'အလင်', shn: 'တၢင်ႇဢၼ်' },
  };
  return map[category]?.[lang] ?? map.other[lang];
}

export function getCardTypeLabel(type: NrcCardType, lang: Language): string {
  const map: Record<NrcCardType, Record<Language, string>> = {
    citizen: {
      my: 'နိုင်ငံသားစိစစ်ရေးကတ်ပြား (နိုင်)',
      en: 'Citizen Card (N)',
      blk: 'ခမ်းသားမတ်ပုံတင်ကတ် (နိုင်)',
      shn: 'မၢႆၾၢင်ၵူၼ်းမိူင်း (နိုင်)',
    },
    associate: {
      my: 'ဧည့်နိုင်ငံသားကတ်ပြား (ဧည့်)',
      en: 'Associate Citizen (AC)',
      blk: 'ဧည့်ခမ်းသားကတ် (ဧည့်)',
      shn: 'မၢႆၾၢင်ၶႅၵ်ႇမိူင်း (ဧည့်)',
    },
    naturalized: {
      my: 'နိုင်ငံသားပြုခွင့်ရကတ်ပြား (ပြု)',
      en: 'Naturalized Citizen (NC)',
      blk: 'ခမ်းသားမာꩻခွင်ꩻလꩻကတ် (ပြု)',
      shn: 'မၢႆၾၢင်လႆႈသုၼ်ႇၵူၼ်းမိူင်း (ပြု)',
    },
  };
  return map[type][lang];
}

export function formatShortDate(iso: string, lang: Language): string {
  try {
    const d = new Date(iso);
    const locale = lang === 'en' ? 'en-GB' : 'my-MM';
    return d.toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export const COPY = {
  brand: {
    my: 'စာရွက်အိတ်',
    en: 'Sarywet Eit',
    blk: 'လိတ်လာႏထုံ',
    shn: 'ထူင်လိၵ်ႈ',
  } as Record<Language, string>,
  brandSub: {
    my: 'ဒစ်ဂျစ်တယ် စာရွက်စာတမ်းအိတ်',
    en: 'Digital ID & Household Vault',
    blk: 'ဒစ်ဂျစ်တယ် လိတ်လာႏထုံ',
    shn: 'ထူင်သိမ်းမၢႆၾၢင် လႄႈ ႁူဝ်ႁိူၼ်း',
  } as Record<Language, string>,
  nav: {
    home: {
      my: 'ပင်မအိတ်',
      en: 'Home',
      blk: 'အထျꩻ',
      shn: 'ၼႃႈႁိူၼ်း',
    },
    nrc: {
      my: 'မှတ်ပုံတင်',
      en: 'NRC Cards',
      blk: 'မတ်ပုံတင်',
      shn: 'မၢႆၾၢင်',
    },
    household: {
      my: 'အိမ်ထောင်စုဇယား',
      en: 'Household',
      blk: 'လမ်းသားစာႏရင်ꩻ',
      shn: 'သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း',
    },
    notes: {
      my: 'မှတ်စု',
      en: 'Notes',
      blk: 'မတ်တောင်ꩻ',
      shn: 'လိၵ်ႈမၢႆတွင်း',
    },
    docs: {
      my: 'ဖိုင်နှင့် AI ခွဲခြမ်း',
      en: 'Files & AI',
      blk: 'ဖိုင်တွမ်ႏ AI',
      shn: 'ၾၢႆႇ လႄႈ AI',
    },
    settings: {
      my: 'လုံခြုံရေးနှင့် အပြင်အဆင်',
      en: 'Security & Style',
      blk: 'လုံႏခြုံႏရေꩻတွမ်ႏ အပြင်အဆင်',
      shn: 'လွင်ႈႁူမ်ႇလူမ်ႈ လႄႈ ႁၢင်ႈၽၢင်',
    },
  },
  navShort: {
    home: { my: 'ပင်မ', en: 'Home', blk: 'အထျꩻ', shn: 'ႁိူၼ်း' },
    nrc: { my: 'မှတ်ပုံတင်', en: 'NRC', blk: 'မတ်ပုံတင်', shn: 'မၢႆၾၢင်' },
    household: { my: 'အိမ်ထောင်စု', en: 'Family', blk: 'လမ်းသား', shn: 'ႁူဝ်ႁိူၼ်း' },
    notes: { my: 'မှတ်စု', en: 'Notes', blk: 'မတ်တောင်ꩻ', shn: 'မၢႆတွင်း' },
    docs: { my: 'ဖိုင်/AI', en: 'Files', blk: 'ဖိုင်/AI', shn: 'ၾၢႆႇ/AI' },
  },
  copySuccess: {
    my: 'ကူးယူပြီးပါပြီ',
    en: 'Copied',
    blk: 'ကူꩻထွူလဲဉ်း',
    shn: 'ထုတ်ႇဢဝ်ယဝ်ႉ',
  } as Record<Language, string>,
  disclaimer: {
    my: 'ဒစ်ဂျစ်တယ်မိတ္တူသည် မိုးရေစို/ပျောက်ဆုံးခြင်းမှ ကာကွယ်ပြီး အလွယ်တကူကိုးကားရန်ဖြစ်သည်။ တချို့တရားဝင်စစ်ဆေးရေးဂိတ်များတွင် မူရင်းလိုအပ်နိုင်ပါသည်။',
    en: 'Digital records protect you from rain or paper damage and speed up form filling. Official checkpoints may still request originals.',
    blk: 'ဒစ်ဂျစ်တယ်မိတ္တူနဝ်ꩻ ရဲးကာႏဖေႏ ခမ်းထီစိုႏ/ထိုꩻမားတဲင် ယံကထွားယိုꩻအီဒျာႏသွူ။ တရာꩻဝင်ႏစစ်ဆေꩻရေꩻဂိတ်ယဟန်ႏနဝ်ꩻ လိုႏနွောင်ꩻဒျာႏ မူရင်းလိတ်လာႏသွူ။',
    shn: 'ၽိုၼ်လိၵ်ႈတီႇၵျိတ်ႇတႄႇၼႆႉ ၸွႆႈၵႅတ်ႇၶႄ ၼမ်ႉၽူၼ်ယမ်း လႄႈ လွင်ႈႁၢႆလၢႆသေ ၸႂ်ႉတူၺ်းလႆႈငၢႆႈငၢႆႈၶႃႈ။ တီႈၵဵတ်ႉၵူတ်ႇထတ်းၵမ်ႈၽွင်ႈၼၼ်ႉ ၸၢင်ႈလူဝ်ႇၽိုၼ်မၼ်းတႄႉယူႇၶႃႈ။',
  } as Record<Language, string>,
  privacyNote: {
    my: 'သင့် Google အကောင့်တစ်ခုတည်းသာ ဖတ်ရှုနိုင်အောင် လုံခြုံရေးစည်းမျဉ်းဖြင့် ကာကွယ်သိမ်းဆည်းထားပါသည်။',
    en: 'Protected with strict per-user security rules — only your signed-in Google account can read or edit these records.',
    blk: 'နာꩻ Google အကောင့်တဗာႏလွုမ်ꩻ ဖတ်ထွားလꩻနွောင်ꩻအောင် ရဲးကာႏသိမ်ꩻခါꩻဖေႏလဲဉ်းသွူ။',
    shn: 'ႁႄႉၵင်ႈသိမ်းဝႆႉပၼ် ႁႂ်ႈ Google ဢၵွင်ႉၸဝ်ႈၵဝ်ႇၵေႃႉလဵဝ်ၵူၺ်း ဢၢၼ်ႇလႄႈမႄးလႆႈၶႃႈ။',
  } as Record<Language, string>,
  sampleTag: {
    my: 'နမူနာ',
    en: 'Sample',
    blk: 'နမူႏနာႏ',
    shn: 'ပိူင်ယၢင်ႇ',
  } as Record<Language, string>,
} as const;
