import type { HouseholdRecord, NrcRecord } from '../types/vault';

export interface RegionOption {
  codeMy: string;
  codeEn: string;
  nameMy: string;
  nameEn: string;
  townships: Array<{ my: string; en: string; labelMy: string }>;
}

export const MYANMAR_NRC_REGIONS: RegionOption[] = [
  {
    codeMy: '၁',
    codeEn: '1',
    nameMy: 'ကချင်ပြည်နယ်',
    nameEn: 'Kachin',
    townships: [
      { my: 'မကန', en: 'MaKaNa', labelMy: 'မြစ်ကြီးနား' },
      { my: 'ဗမန', en: 'BaMaNa', labelMy: 'ဗန်းမော်' },
      { my: 'မညန', en: 'MaNyaNa', labelMy: 'မိုးညှင်း' },
      { my: 'ဖကန', en: 'PhaKaNa', labelMy: 'ဖားကန့်' },
    ],
  },
  {
    codeMy: '၂',
    codeEn: '2',
    nameMy: 'ကယားပြည်နယ်',
    nameEn: 'Kayah',
    townships: [
      { my: 'လကန', en: 'LaKaNa', labelMy: 'လွိုင်ကော်' },
      { my: 'ဒမဆ', en: 'DaMaSa', labelMy: 'ဒီးမော့ဆို' },
    ],
  },
  {
    codeMy: '၃',
    codeEn: '3',
    nameMy: 'ကရင်ပြည်နယ်',
    nameEn: 'Kayin',
    townships: [
      { my: 'ဘအန', en: 'BaANa', labelMy: 'ဘားအံ' },
      { my: 'မဝတ', en: 'MaWaTa', labelMy: 'မြဝတီ' },
      { my: 'ကကရ', en: 'KaKaYa', labelMy: 'ကော့ကရိတ်' },
    ],
  },
  {
    codeMy: '၄',
    codeEn: '4',
    nameMy: 'ချင်းပြည်နယ်',
    nameEn: 'Chin',
    townships: [
      { my: 'ဟခန', en: 'HaKhaNa', labelMy: 'ဟားခါး' },
      { my: 'ဖလန', en: 'PhaLaNa', labelMy: 'ဖလမ်း' },
      { my: 'တတန', en: 'TaTaNa', labelMy: 'တီးတိန်' },
    ],
  },
  {
    codeMy: '၅',
    codeEn: '5',
    nameMy: 'စစ်ကိုင်းတိုင်း',
    nameEn: 'Sagaing',
    townships: [
      { my: 'မရန', en: 'MaYaNa', labelMy: 'မုံရွာ' },
      { my: 'စကန', en: 'SaKaNa', labelMy: 'စစ်ကိုင်း' },
      { my: 'ရဘန', en: 'YaBaNa', labelMy: 'ရွှေဘို' },
      { my: 'ကလန', en: 'KaLaNa', labelMy: 'ကလေး' },
    ],
  },
  {
    codeMy: '၆',
    codeEn: '6',
    nameMy: 'တနင်္သာရီတိုင်း',
    nameEn: 'Tanintharyi',
    townships: [
      { my: 'ထဝန', en: 'HtaWaNa', labelMy: 'ထားဝယ်' },
      { my: 'မမန', en: 'MaMaNa', labelMy: 'မြိတ်' },
      { my: 'ကသန', en: 'KaThaNa', labelMy: 'ကော့သောင်း' },
    ],
  },
  {
    codeMy: '၇',
    codeEn: '7',
    nameMy: 'ပဲခူးတိုင်း',
    nameEn: 'Bago',
    townships: [
      { my: 'ပခန', en: 'PaKhaNa', labelMy: 'ပဲခူး' },
      { my: 'ပမန', en: 'PaMaNa', labelMy: 'ပြည်' },
      { my: 'တငန', en: 'TaNgaNa', labelMy: 'တောင်ငူ' },
      { my: 'ညလပ', en: 'NyaLaPa', labelMy: 'ညောင်လေးပင်' },
    ],
  },
  {
    codeMy: '၈',
    codeEn: '8',
    nameMy: 'မကွေးတိုင်း',
    nameEn: 'Magway',
    townships: [
      { my: 'မကန', en: 'MaKaNa', labelMy: 'မကွေး' },
      { my: 'ပခက', en: 'PaKhaKa', labelMy: 'ပခုက္ကူ' },
      { my: 'ရနခ', en: 'YaNaKha', labelMy: 'ရေနံချောင်း' },
      { my: 'မဘန', en: 'MaBaNa', labelMy: 'မင်းဘူး' },
    ],
  },
  {
    codeMy: '၉',
    codeEn: '9',
    nameMy: 'မန္တလေးတိုင်း',
    nameEn: 'Mandalay',
    townships: [
      { my: 'မဟမ', en: 'MaHaMa', labelMy: 'မဟာအောင်မြေ' },
      { my: 'ခအဇ', en: 'KhaAZa', labelMy: 'ချမ်းအေးသာစံ' },
      { my: 'ခမစ', en: 'KhaMaSa', labelMy: 'ချမ်းမြသာစည်' },
      { my: 'အမဇ', en: 'AMaZa', labelMy: 'အောင်မြေသာစံ' },
      { my: 'ပမန', en: 'PaMaNa', labelMy: 'ပြည်ကြီးတံခွန်' },
      { my: 'ပဥလ', en: 'PaULa', labelMy: 'ပြင်ဦးလွင်' },
      { my: 'မထလ', en: 'MaHtaLa', labelMy: 'မိတ္ထီလာ' },
      { my: 'ဇဗသ', en: 'ZaBaTha', labelMy: 'နေပြည်တော် (ဇမ္ဗူသီရိ)' },
    ],
  },
  {
    codeMy: '၁၀',
    codeEn: '10',
    nameMy: 'မွန်ပြည်နယ်',
    nameEn: 'Mon',
    townships: [
      { my: 'မလမ', en: 'MaLaMa', labelMy: 'မော်လမြိုင်' },
      { my: 'သထန', en: 'ThaHtaNa', labelMy: 'သထုံ' },
      { my: 'မဒန', en: 'MaDaNa', labelMy: 'မုဒုံ' },
      { my: 'ရမန', en: 'YaMaNa', labelMy: 'ရေး' },
    ],
  },
  {
    codeMy: '၁၁',
    codeEn: '11',
    nameMy: 'ရခိုင်ပြည်နယ်',
    nameEn: 'Rakhine',
    townships: [
      { my: 'စတန', en: 'SaTaNa', labelMy: 'စစ်တွေ' },
      { my: 'သတန', en: 'ThaTaNa', labelMy: 'သံတွဲ' },
      { my: 'ကဖန', en: 'KaPhaNa', labelMy: 'ကျောက်ဖြူ' },
    ],
  },
  {
    codeMy: '၁၂',
    codeEn: '12',
    nameMy: 'ရန်ကုန်တိုင်း',
    nameEn: 'Yangon',
    townships: [
      { my: 'မရက', en: 'MaYaKa', labelMy: 'မရမ်းကုန်း' },
      { my: 'ကမရ', en: 'KaMaYa', labelMy: 'ကမာရွတ်' },
      { my: 'စခန', en: 'SaKhaNa', labelMy: 'စမ်းချောင်း' },
      { my: 'ဗဟန', en: 'BaHaNa', labelMy: 'ဗဟန်း' },
      { my: 'လမတ', en: 'LaMaTa', labelMy: 'လမ်းမတော်' },
      { my: 'တမန', en: 'TaMaNa', labelMy: 'တာမွေ' },
      { my: 'ရကန', en: 'YaKaNa', labelMy: 'ရန်ကင်း' },
      { my: 'သဃက', en: 'ThaGaKa', labelMy: 'သင်္ဃန်းကျွန်း' },
      { my: 'အစန', en: 'ASaNa', labelMy: 'အင်းစိန်' },
      { my: 'လသယ', en: 'LaThaYa', labelMy: 'လှိုင်သာယာ' },
      { my: 'လမန', en: 'LaMaNa', labelMy: 'လှိုင်' },
      { my: 'ဥကမ', en: 'UKaMa', labelMy: 'မြောက်ဥက္ကလာပ' },
      { my: 'ဥကတ', en: 'UKaTa', labelMy: 'တောင်ဥက္ကလာပ' },
      { my: 'ဒဂမ', en: 'DaGaMa', labelMy: 'ဒဂုံမြို့သစ် (မြောက်ပိုင်း)' },
      { my: 'ဒဂတ', en: 'DaGaTa', labelMy: 'ဒဂုံမြို့သစ် (တောင်ပိုင်း)' },
      { my: 'သကတ', en: 'ThaKaTa', labelMy: 'သာကေတ' },
      { my: 'မဂဒ', en: 'MaGaDa', labelMy: 'မင်္ဂလာဒုံ' },
      { my: 'ပဘတ', en: 'PaBaTa', labelMy: 'ပန်းဘဲတန်း' },
      { my: 'ကတတ', en: 'KaTaTa', labelMy: 'ကျောက်တံတား' },
    ],
  },
  {
    codeMy: '၁၃',
    codeEn: '13',
    nameMy: 'ရှမ်းပြည်နယ်',
    nameEn: 'Shan',
    townships: [
      { my: 'တကန', en: 'TaKaNa', labelMy: 'တောင်ကြီး' },
      { my: 'လရန', en: 'LaYaNa', labelMy: 'လားရှိုး' },
      { my: 'ကတန', en: 'KaTaNa', labelMy: 'ကျိုင်းတုံ' },
      { my: 'မဆန', en: 'MaSaNa', labelMy: 'မူဆယ်' },
      { my: 'ကလန', en: 'KaLaNa', labelMy: 'ကလော' },
    ],
  },
  {
    codeMy: '၁၄',
    codeEn: '14',
    nameMy: 'ဧရာဝတီတိုင်း',
    nameEn: 'Ayeyarwady',
    townships: [
      { my: 'ပသန', en: 'PaThaNa', labelMy: 'ပုသိမ်' },
      { my: 'ဟသတ', en: 'HaThaTa', labelMy: 'ဟင်္သာတ' },
      { my: 'မအပ', en: 'MaAPa', labelMy: 'မအူပင်' },
      { my: 'မမန', en: 'MaMaNa', labelMy: 'မြောင်းမြ' },
      { my: 'ဖပန', en: 'PhaPaNa', labelMy: 'ဖျာပုံ' },
    ],
  },
];

export const SAMPLE_NRC_RECORDS: NrcRecord[] = [
  {
    id: 'sample-nrc-1',
    isSample: true,
    isPrimary: true,
    label: 'ကိုယ်ပိုင် (အိမ်ထောင်ဦးစီး)',
    fullName: 'ဦးကျော်မင်းထွန်း',
    fullNameEn: 'U Kyaw Min Htun',
    nrcNumber: '၁၂/မရက(နိုင်)၁၄၈၂၉၃',
    nrcNumberEn: '12/MaYaKa(N)148293',
    cardType: 'citizen',
    fatherName: 'ဦးတင်အောင်',
    dateOfBirth: '၁၄-၀၅-၁၉၉၂',
    race: 'ဗမာ',
    religion: 'ဗုဒ္ဓ',
    bloodType: 'O (+)',
    height: '၅ ပေ ၇ လက်မ',
    occupation: 'အင်ဂျင်နီယာ (ကုမ္ပဏီဝန်ထမ်း)',
    distinguishingMarks: 'ယာဘက်ပါးပေါ် မှဲ့တစ်လုံး',
    address: 'အမှတ် (၄၂/ခ)၊ ပါရမီလမ်းသွယ် (၃)၊ (၄) ရပ်ကွက်၊ မရမ်းကုန်းမြို့နယ်၊ ရန်ကုန်တိုင်းဒေသကြီး',
    issueDate: '၂၁-၀၆-၂၀၁၀',
    serialNo: 'ကခ-၀၈၄၃၁၂',
    portraitUrl: '/src/assets/images/nrc_portrait_male_1796452843205.jpg',
    updatedAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'sample-nrc-2',
    isSample: true,
    isPrimary: false,
    label: 'ဇနီး',
    fullName: 'ဒေါ်သီတာအောင်',
    fullNameEn: 'Daw Thidar Aung',
    nrcNumber: '၁၂/ကမရ(နိုင်)၀၉၃၄၁၈',
    nrcNumberEn: '12/KaMaYa(N)093418',
    cardType: 'citizen',
    fatherName: 'ဦးမျိုးညွန့်',
    dateOfBirth: '၀၃-၁၁-၁၉၉၅',
    race: 'ဗမာ',
    religion: 'ဗုဒ္ဓ',
    bloodType: 'A (+)',
    height: '၅ ပေ ၃ လက်မ',
    occupation: 'စာရင်းကိုင်',
    distinguishingMarks: 'မရှိ',
    address: 'အမှတ် (၄၂/ခ)၊ ပါရမီလမ်းသွယ် (၃)၊ (၄) ရပ်ကွက်၊ မရမ်းကုန်းမြို့နယ်၊ ရန်ကုန်တိုင်းဒေသကြီး',
    issueDate: '၁၂-၀၁-၂၀၁၄',
    serialNo: 'မရ-၁၁၉၀၄၅',
    portraitUrl: '/src/assets/images/nrc_portrait_female_1796452843802.jpg',
    updatedAt: '2026-11-20T09:05:00.000Z',
  },
];

export const SAMPLE_HOUSEHOLD_RECORD: HouseholdRecord = {
  id: 'sample-hh-1',
  isSample: true,
  title: 'မရမ်းကုန်း အိမ်ထောင်စုစာရင်း',
  serialNumber: 'ပုံစံ ၆၆/၆ · အမှတ် ၀၄၈၂၉/မရက',
  householdCode: 'YGN-MYK-04-019482',
  issuingOffice: 'မရမ်းကုန်းမြို့နယ် လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဦးစီးဌာန',
  region: 'ရန်ကုန်တိုင်းဒေသကြီး',
  township: 'မရမ်းကုန်းမြို့နယ်',
  wardOrVillage: '(၄) ရပ်ကွက်',
  streetAddress: 'ပါရမီလမ်းသွယ် (၃)',
  houseNumber: 'အမှတ် (၄၂/ခ)',
  issueDate: '၁၈-၀၈-၂၀၂၁',
  updatedAt: '2026-11-20T09:10:00.000Z',
  members: [
    {
      id: 'm-1',
      fullName: 'ဦးကျော်မင်းထွန်း',
      relationship: 'အိမ်ထောင်ဦးစီး',
      gender: 'ကျား',
      dateOfBirth: '၁၄-၀၅-၁၉၉၂',
      fatherName: 'ဦးတင်အောင်',
      motherName: 'ဒေါ်ခင်မာရီ',
      raceReligion: 'ဗမာ / ဗုဒ္ဓ',
      nrcNumber: '၁၂/မရက(နိုင်)၁၄၈၂၉၃',
      occupation: 'ကုမ္ပဏီဝန်ထမ်း',
      notes: 'UID ပြီး',
    },
    {
      id: 'm-2',
      fullName: 'ဒေါ်သီတာအောင်',
      relationship: 'ဇနီး',
      gender: 'မ',
      dateOfBirth: '၀၃-၁၁-၁၉၉၅',
      fatherName: 'ဦးမျိုးညွန့်',
      motherName: 'ဒေါ်အေးအေးမွန်',
      raceReligion: 'ဗမာ / ဗုဒ္ဓ',
      nrcNumber: '၁၂/ကမရ(နိုင်)၀၉၃၄၁၈',
      occupation: 'စာရင်းကိုင်',
      notes: 'UID ပြီး',
    },
    {
      id: 'm-3',
      fullName: 'မောင်ဘုန်းမြတ်ကျော်',
      relationship: 'သား',
      gender: 'ကျား',
      dateOfBirth: '၂၂-၀၂-၂၀၂၀',
      fatherName: 'ဦးကျော်မင်းထွန်း',
      motherName: 'ဒေါ်သီတာအောင်',
      raceReligion: 'ဗမာ / ဗုဒ္ဓ',
      nrcNumber: 'မပြုလုပ်ရသေး',
      occupation: 'ကျောင်းသား',
      notes: 'မွေးစာရင်း ရှိ',
    },
    {
      id: 'm-4',
      fullName: 'ဒေါ်ခင်မာရီ',
      relationship: 'မိခင်',
      gender: 'မ',
      dateOfBirth: '၀၉-၀၉-၁၉၆၄',
      fatherName: 'ဦးဘသန်း',
      motherName: 'ဒေါ်မြကြည်',
      raceReligion: 'ဗမာ / ဗုဒ္ဓ',
      nrcNumber: '၁၂/မရက(နိုင်)၀၃၁၈၅၆',
      occupation: 'မှီခို',
      notes: 'UID ပြီး',
    },
  ],
};

export function maskSensitiveNumber(value: string, masked: boolean): string {
  if (!masked || !value) return value;
  const trimmed = value.trim();
  if (trimmed.length <= 6) return '••••••';
  return trimmed.slice(0, Math.max(4, trimmed.length - 5)) + '•••••';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileKindLabel(mimeType: string, fileName: string): string {
  const lower = (fileName || '').toLowerCase();
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'PDF';
  if (mimeType.includes('wordprocessingml') || lower.endsWith('.docx')) return 'DOCX';
  if (mimeType.includes('spreadsheetml') || lower.endsWith('.xlsx')) return 'XLSX';
  if (mimeType.includes('presentationml') || lower.endsWith('.pptx')) return 'PPTX';
  if (mimeType.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/.test(lower)) return 'IMAGE';
  return 'FILE';
}
