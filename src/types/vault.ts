export type Language = 'my' | 'en' | 'blk' | 'shn';

export type ThemeMode = 'light' | 'dark';

export type BgPreset =
  | 'jade'
  | 'ocean'
  | 'royal'
  | 'ruby'
  | 'amber'
  | 'forest'
  | 'rose'
  | 'midnight';

export type NavTab = 'home' | 'nrc' | 'household' | 'notes' | 'docs' | 'settings';

export type NrcCardType = 'citizen' | 'associate' | 'naturalized';

export type NoteCategory = 'personal' | 'travel' | 'emergency' | 'document' | 'other';

export interface PrivateNote {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NrcRecord {
  id: string;
  isSample?: boolean;
  isPrimary?: boolean;
  label: string; // e.g. ကိုယ်ပိုင် (Self), ဇနီး (Spouse), ဖခင် (Father)
  fullName: string;
  fullNameEn?: string;
  nrcNumber: string; // e.g. ၁၂/မရက(နိုင်)၁၄၈၂၉၃
  nrcNumberEn?: string; // e.g. 12/MaYaKa(N)148293
  cardType: NrcCardType;
  fatherName: string;
  dateOfBirth: string;
  race: string;
  religion: string;
  bloodType: string;
  height: string;
  occupation: string;
  distinguishingMarks: string;
  address: string;
  issueDate: string;
  serialNo?: string;
  portraitUrl?: string; // data URL, asset URL, or undefined
  frontImageBlobId?: string; // IndexedDB blob key
  backImageBlobId?: string; // IndexedDB blob key
  updatedAt: string;
}

export interface HouseholdMember {
  id: string;
  fullName: string;
  relationship: string; // အိမ်ထောင်ဦးစီး, ဇနီး, သား, သမီး, ...
  gender: 'ကျား' | 'မ';
  dateOfBirth: string;
  fatherName: string;
  motherName: string;
  raceReligion: string;
  nrcNumber: string;
  occupation: string;
  notes: string;
}

export interface HouseholdRecord {
  id: string;
  isSample?: boolean;
  title: string;
  serialNumber: string; // အမှတ်စဉ်
  householdCode: string; // အိမ်ထောင်စုအမှတ် / UID
  issuingOffice: string; // မြို့နယ်ဦးစီးမှူးရုံး
  region: string; // တိုင်းဒေသကြီး / ပြည်နယ်
  township: string; // မြို့နယ်
  wardOrVillage: string; // ရပ်ကွက် / ကျေးရွာအုပ်စု
  streetAddress: string; // လမ်းအမည်
  houseNumber: string; // အိမ်အမှတ်
  issueDate: string;
  members: HouseholdMember[];
  frontPageBlobId?: string;
  backPageBlobId?: string;
  frontPageName?: string;
  backPageName?: string;
  frontPageMime?: string;
  backPageMime?: string;
  updatedAt: string;
}

export type DocumentCategory =
  | 'nrc'
  | 'household'
  | 'passport'
  | 'license'
  | 'certificate'
  | 'other';

export interface ExtractedField {
  label: string;
  value: string;
}

export interface NrcDraft {
  fullName?: string;
  nrcNumber?: string;
  fatherName?: string;
  dateOfBirth?: string;
  race?: string;
  religion?: string;
  bloodType?: string;
  height?: string;
  occupation?: string;
  distinguishingMarks?: string;
  address?: string;
  issueDate?: string;
  cardType?: string;
}

export interface HouseholdDraftMember {
  fullName?: string;
  relationship?: string;
  gender?: string;
  dateOfBirth?: string;
  fatherName?: string;
  motherName?: string;
  raceReligion?: string;
  nrcNumber?: string;
  occupation?: string;
  notes?: string;
}

export interface HouseholdDraft {
  serialNumber?: string;
  householdCode?: string;
  issuingOffice?: string;
  region?: string;
  township?: string;
  wardOrVillage?: string;
  streetAddress?: string;
  houseNumber?: string;
  issueDate?: string;
  members?: HouseholdDraftMember[];
}

export interface DocumentAnalysis {
  title: string;
  category: DocumentCategory;
  summary: string;
  keyPoints: string[];
  extractedFields: ExtractedField[];
  warnings: string[];
  suggestedQuestions: string[];
  nrcDraft?: NrcDraft | null;
  householdDraft?: HouseholdDraft | null;
  analyzedAt: string;
  model?: string;
  transport?: 'inlineData' | 'filesApi';
}

export interface QaMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface VaultDocument {
  id: string;
  blobId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  title: string;
  category: DocumentCategory;
  notes: string;
  uploadedAt: string;
  analysis?: DocumentAnalysis;
  qaHistory: QaMessage[];
}

export interface VaultSettings {
  language: Language;
  theme: ThemeMode;
  bgPreset: BgPreset;
  ledEnabled: boolean;
  text3dEnabled: boolean;
  profileNote: string;
  privacyMasked: boolean;
  pinHash: string | null; // SHA-256 hex or null when unlocked/disabled
}

export interface QuickShowPayload {
  type: 'nrc' | 'household' | 'blob';
  title: string;
  subtitle?: string;
  nrc?: NrcRecord;
  household?: HouseholdRecord;
  blobId?: string;
  mimeType?: string;
  copyText?: string;
  copyLabel?: string;
}
