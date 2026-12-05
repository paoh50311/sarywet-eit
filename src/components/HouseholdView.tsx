import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FileImage,
  Loader2,
  Maximize2,
  Plus,
  ScanText,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  HouseholdMember,
  HouseholdRecord,
  Language,
  QuickShowPayload,
} from '../types/vault';
import { maskSensitiveNumber } from '../data/nrcCatalog';
import { createId, deleteBlob, saveBlob } from '../lib/vaultStorage';
import {
  analyzeDocumentFile,
  DocumentApiError,
  inferMimeType,
  isSupportedFile,
  SUPPORTED_FILE_ACCEPT,
} from '../lib/apiClient';
import { COPY, tr } from '../lib/i18n';

interface HouseholdViewProps {
  households: HouseholdRecord[];
  language: Language;
  masked: boolean;
  onSaveHousehold: (record: HouseholdRecord, previousMemberIds?: string[]) => void;
  onDeleteHousehold: (id: string) => void;
  onQuickShow: (payload: QuickShowPayload) => void;
  onToast: (message: string) => void;
}

const EMPTY_MEMBER = (): Omit<HouseholdMember, 'id'> => ({
  fullName: '',
  relationship: 'မိသားစုဝင်',
  gender: 'ကျား',
  dateOfBirth: '',
  fatherName: '',
  motherName: '',
  raceReligion: 'ဗမာ / ဗုဒ္ဓ',
  nrcNumber: '',
  occupation: '',
  notes: '',
});

const EMPTY_HOUSEHOLD = (): HouseholdRecord => ({
  id: createId('hh'),
  isSample: false,
  title: 'အိမ်ထောင်စုစာရင်း အသစ်',
  serialNumber: 'ပုံစံ ၆၆/၆',
  householdCode: '',
  issuingOffice: '',
  region: '',
  township: '',
  wardOrVillage: '',
  streetAddress: '',
  houseNumber: '',
  issueDate: '',
  members: [],
  updatedAt: new Date().toISOString(),
});

const inputCls =
  'w-full h-11 px-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#0D1412] text-sm text-[#121C1A] dark:text-[#ECF1EF] placeholder:text-[#73827F]';
const labelCls = 'block text-xs font-medium text-[#52605D] dark:text-[#9AA8A4] mb-1';

export function HouseholdView({
  households,
  language,
  masked,
  onSaveHousehold,
  onDeleteHousehold,
  onQuickShow,
  onToast,
}: HouseholdViewProps) {
  const isEn = language === 'en';
  const [selectedId, setSelectedId] = useState<string>(households[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editingHeader, setEditingHeader] = useState<HouseholdRecord | null>(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER());

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [confirmDeleteHh, setConfirmDeleteHh] = useState(false);

  const scanRef = useRef<HTMLInputElement | null>(null);
  const frontScanRef = useRef<HTMLInputElement | null>(null);
  const backScanRef = useRef<HTMLInputElement | null>(null);

  const active =
    households.find((h) => h.id === selectedId) ?? households[0] ?? null;

  const fullAddress = active
    ? [
        active.houseNumber,
        active.streetAddress,
        active.wardOrVillage,
        active.township,
        active.region,
      ]
        .filter(Boolean)
        .join('၊ ')
    : '';

  const filteredMembers = active
    ? active.members.filter((m) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.nrcNumber.toLowerCase().includes(q) ||
          m.relationship.toLowerCase().includes(q)
        );
      })
    : [];

  const handleCopy = (val: string, key: string, label: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedId(key);
    onToast(`${label} ${isEn ? 'copied' : 'ကူးယူပြီးပါပြီ'}`);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleAttachPage = async (side: 'front' | 'back', file: File) => {
    if (!active) return;
    const blobId = createId(`hh-${side}`);
    const mime = inferMimeType(file);
    await saveBlob(blobId, file);
    const updated: HouseholdRecord = {
      ...active,
      isSample: false,
      ...(side === 'front'
        ? { frontPageBlobId: blobId, frontPageName: file.name, frontPageMime: mime }
        : { backPageBlobId: blobId, backPageName: file.name, backPageMime: mime }),
      updatedAt: new Date().toISOString(),
    };
    onSaveHousehold(
      updated,
      active.members.map((m) => m.id)
    );
    onToast(
      side === 'front'
        ? isEn
          ? 'Front page attached'
          : 'အရှေ့စာမျက်နှာ တွဲပြီးပါပြီ'
        : isEn
        ? 'Back page attached'
        : 'အနောက်စာမျက်နှာ တွဲပြီးပါပြီ'
    );
  };

  const handleScanForm66 = async (file: File) => {
    if (!isSupportedFile(file)) {
      setScanError(
        isEn
          ? 'Supported: PDF, DOCX, XLSX, PPTX, JPG, PNG, WEBP.'
          : 'PDF, DOCX, XLSX, PPTX, JPG, PNG, WEBP ဖိုင်များသာ တင်နိုင်ပါသည်။'
      );
      return;
    }

    setIsScanning(true);
    setScanError(null);
    try {
      const mime = inferMimeType(file);
      const analysis = await analyzeDocumentFile(file, file.name, mime, {
        language,
        hint: 'household',
      });

      const blobId = createId('hh-front');
      await saveBlob(blobId, file);

      const d = analysis.householdDraft;
      const extractedMembers: HouseholdMember[] = (d?.members ?? [])
        .filter((m) => m && m.fullName && m.fullName.trim())
        .map((m) => ({
          id: createId('m'),
          fullName: (m.fullName || '').trim().slice(0, 160),
          relationship: (m.relationship || 'မိသားစုဝင်').trim().slice(0, 80),
          gender:
            m.gender === 'မ' ||
            m.gender?.toLowerCase() === 'f' ||
            m.gender?.toLowerCase() === 'female'
              ? 'မ'
              : 'ကျား',
          dateOfBirth: (m.dateOfBirth || '').trim().slice(0, 40),
          fatherName: (m.fatherName || '').trim().slice(0, 160),
          motherName: (m.motherName || '').trim().slice(0, 160),
          raceReligion: (m.raceReligion || '').trim().slice(0, 100),
          nrcNumber: (m.nrcNumber || '').trim().slice(0, 80),
          occupation: (m.occupation || '').trim().slice(0, 120),
          notes: (m.notes || '').trim().slice(0, 200),
        }));

      const newRecord: HouseholdRecord = {
        id: createId('hh'),
        isSample: false,
        title: (
          analysis.title ||
          (d?.township ? `${d.township} အိမ်ထောင်စုစာရင်း` : file.name)
        ).slice(0, 160),
        serialNumber: (d?.serialNumber || 'ပုံစံ ၆၆/၆').slice(0, 120),
        householdCode: (d?.householdCode || '').slice(0, 80),
        issuingOffice: (d?.issuingOffice || '').slice(0, 240),
        region: (d?.region || '').slice(0, 100),
        township: (d?.township || '').slice(0, 100),
        wardOrVillage: (d?.wardOrVillage || '').slice(0, 120),
        streetAddress: (d?.streetAddress || '').slice(0, 160),
        houseNumber: (d?.houseNumber || '').slice(0, 80),
        issueDate: (d?.issueDate || '').slice(0, 40),
        members: extractedMembers,
        frontPageBlobId: blobId,
        frontPageName: file.name.slice(0, 180),
        frontPageMime: mime.slice(0, 120),
        updatedAt: new Date().toISOString(),
      };

      onSaveHousehold(newRecord, []);
      setSelectedId(newRecord.id);
      onToast(
        extractedMembers.length > 0
          ? isEn
            ? `Imported ${extractedMembers.length} members.`
            : `မိသားစုဝင် ${extractedMembers.length} ဦး ထုတ်ယူသိမ်းဆည်းပြီးပါပြီ။`
          : isEn
          ? 'Attached as a new household record.'
          : 'အိမ်ထောင်စုစာရင်းအသစ်အဖြစ် တွဲသိမ်းပြီးပါပြီ။'
      );
    } catch (err) {
      if (err instanceof DocumentApiError) {
        setScanError(isEn ? err.message : err.messageMy);
      } else {
        setScanError(
          isEn ? 'Could not scan this file.' : 'ဖိုင်ကို ဖတ်ရှုမရပါ။ ထပ်မံကြိုးစားပေးပါ။'
        );
      }
    } finally {
      setIsScanning(false);
      if (scanRef.current) scanRef.current.value = '';
    }
  };

  const openAddMember = () => {
    setEditingMemberId(null);
    setMemberForm(EMPTY_MEMBER());
    setMemberModalOpen(true);
  };

  const openEditMember = (m: HouseholdMember) => {
    setEditingMemberId(m.id);
    setMemberForm({
      fullName: m.fullName,
      relationship: m.relationship,
      gender: m.gender,
      dateOfBirth: m.dateOfBirth,
      fatherName: m.fatherName,
      motherName: m.motherName,
      raceReligion: m.raceReligion,
      nrcNumber: m.nrcNumber,
      occupation: m.occupation,
      notes: m.notes,
    });
    setMemberModalOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !memberForm.fullName.trim()) return;
    const prevIds = active.members.map((m) => m.id);
    const nextMembers = editingMemberId
      ? active.members.map((m) =>
          m.id === editingMemberId ? { ...memberForm, id: editingMemberId } : m
        )
      : [...active.members, { ...memberForm, id: createId('m') }];

    onSaveHousehold(
      {
        ...active,
        isSample: false,
        members: nextMembers,
        updatedAt: new Date().toISOString(),
      },
      prevIds
    );
    setMemberModalOpen(false);
    onToast(
      editingMemberId
        ? isEn
          ? 'Member updated'
          : 'မိသားစုဝင် ပြင်ဆင်ပြီးပါပြီ'
        : isEn
        ? 'Member added'
        : 'မိသားစုဝင် ထည့်သွင်းပြီးပါပြီ'
    );
  };

  const handleDeleteMember = (memberId: string) => {
    if (!active) return;
    const prevIds = active.members.map((m) => m.id);
    onSaveHousehold(
      {
        ...active,
        isSample: false,
        members: active.members.filter((m) => m.id !== memberId),
        updatedAt: new Date().toISOString(),
      },
      prevIds
    );
    onToast(isEn ? 'Member removed' : 'မိသားစုဝင် ဖယ်ရှားပြီးပါပြီ');
  };

  const handleSaveHeader = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHeader) return;
    const updated: HouseholdRecord = {
      ...editingHeader,
      isSample: false,
      title: (editingHeader.title.trim() || 'အိမ်ထောင်စုစာရင်း').slice(0, 160),
      updatedAt: new Date().toISOString(),
    };
    onSaveHousehold(
      updated,
      updated.members.map((m) => m.id)
    );
    setSelectedId(updated.id);
    setEditingHeader(null);
    onToast(isEn ? 'Household info saved' : 'အိမ်ထောင်စုစာရင်း သိမ်းဆည်းပြီးပါပြီ');
  };

  const handleDeleteActiveHousehold = async () => {
    if (!active) return;
    if (active.frontPageBlobId) await deleteBlob(active.frontPageBlobId).catch(() => {});
    if (active.backPageBlobId) await deleteBlob(active.backPageBlobId).catch(() => {});
    onDeleteHousehold(active.id);
    setConfirmDeleteHh(false);
    onToast(isEn ? 'Household list deleted' : 'အိမ်ထောင်စုစာရင်း ဖျက်ပြီးပါပြီ');
  };

  const maleCount = active ? active.members.filter((m) => m.gender === 'ကျား').length : 0;
  const femaleCount = active ? active.members.filter((m) => m.gender === 'မ').length : 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-[#121C1A] dark:text-white text-3d-hero">
            {tr(language, {
              my: 'အိမ်ထောင်စုဇယား (၆၆/၆)',
              en: 'Household List (66/6)',
              blk: 'လမ်းသားစာႏရင်ꩻ (၆၆/၆)',
              shn: 'သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း (66/6)',
            })}
          </h1>
          <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
            {tr(language, {
              my: 'မိုးရေစိုမှာမပူဘဲ အမြန်ထုတ်ပြနိုင်ပါသည်။',
              en: 'Safe from rain, always in your phone.',
              blk: 'ခမ်းထီစိုႏခိုးလျားလိုႏတဝ်း ထုတ်နယ်မွိုင်လꩻ။',
              shn: 'ဢမ်ႇလူဝ်ႇမႆႈၸႂ်ၼမ်ႉၽူၼ်ယမ်း ပိုတ်ႇၼႄဝႆးလႆႈ။',
            })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingHeader(EMPTY_HOUSEHOLD())}
          className="btn-3d min-h-[40px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer text-3d-white"
        >
          <Plus className="w-4 h-4" />
          <span>
            {tr(language, { my: 'အသစ်', en: 'New', blk: 'တသာ', shn: 'မႂ်ႇ' })}
          </span>
        </button>
      </div>

      {/* AI Scan quick bar */}
      <input
        ref={scanRef}
        type="file"
        accept={SUPPORTED_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleScanForm66(f);
        }}
      />
      <div className="led-box-slim rounded-xl">
        <button
          type="button"
          disabled={isScanning}
          onClick={() => scanRef.current?.click()}
          className="w-full min-h-[44px] px-4 rounded-[10.5px] bg-[#E6F1EE]/95 dark:bg-[#132B24]/95 text-[#0F5C4D] dark:text-[#8EE0CB] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isScanning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ScanText className="w-4 h-4" />
          )}
          <span>
            {isScanning
              ? tr(language, {
                  my: 'ဇယားဖတ်ရှုနေပါသည်...',
                  en: 'Extracting Form 66/6 rows...',
                  blk: 'အဝ်ႏဖတ်ထွားစာႏရင်ꩻ...',
                  shn: 'တိုၵ်ႉဢၢၼ်ႇသဵၼ်ႈမၢႆယူႇ...',
                })
              : tr(language, {
                  my: 'AI ဖြင့် အိမ်ထောင်စုစာရွက် ဖတ်ထည့်ရန်',
                  en: 'AI Scan Form 66/6 (Photo / PDF / Excel)',
                  blk: 'ဖတ်သော့ꩻလမ်းသားစာႏရင်ꩻ တွမ်ႏ AI',
                  shn: 'ဢၢၼ်ႇသဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်းတင်း AI',
                })}
          </span>
        </button>
      </div>

      {scanError && (
        <p className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-3.5 py-2.5">
          {scanError}
        </p>
      )}

      {/* Switcher if multiple lists */}
      {households.length > 1 && (
        <div className="flex items-center gap-1 p-1 bg-[#EEF2F0] dark:bg-[#141F1C] rounded-xl overflow-x-auto no-scrollbar">
          {households.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                setSelectedId(h.id);
                setConfirmDeleteHh(false);
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active?.id === h.id
                  ? 'bg-white dark:bg-[#1E2E2A] text-[#121C1A] dark:text-white border border-[#DCE3E0] dark:border-[#2E443E]'
                  : 'text-[#52605D] dark:text-[#9AA8A4]'
              }`}
            >
              {h.title}
            </button>
          ))}
        </div>
      )}

      {!active ? (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'သိမ်းဆည်းထားသော အိမ်ထောင်စုဇယား မရှိသေးပါ',
                en: 'No household list saved yet',
                blk: 'လမ်းသားစာႏရင်ꩻ အဲဉ်ထဝ်းဒွိုန်း',
                shn: 'ပႆႇမီးသဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်းၶႃႈ',
              })}
            </p>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
              {tr(language, {
                my: 'အပေါ်ပါ AI ခလုတ်ဖြင့် ဓာတ်ပုံ/PDF တင်နိုင်သလို ကိုယ်တိုင်လည်း ဖြည့်သွင်းနိုင်ပါသည်။',
                en: 'Tap the AI scan button above or create a list manually.',
                blk: 'ဒင်ႏပုံႏ/PDF တွမ်ႏ AI လꩻ၊ တဲမ်းသော့ꩻနမ်းတဲ့ လꩻဒျာႏသွူ။',
                shn: 'တၢင်ႇၶႅပ်းႁၢင်ႈ/PDF တင်း AI ဢမ်ႇၼၼ် တႅမ်ႈသႂ်ႇႁင်းၵူၺ်းလႆႈၶႃႈ။',
              })}
            </p>
            <button
              type="button"
              onClick={() => setEditingHeader(EMPTY_HOUSEHOLD())}
              className="btn-3d min-h-[44px] px-4 rounded-xl bg-[#0F5C4D] text-white text-xs font-bold cursor-pointer text-3d-white"
            >
              {tr(language, {
                my: 'ကိုယ်တိုင်ဖြည့်မည်',
                en: 'Create Manually',
                blk: 'တဲမ်းသော့ꩻနမ်း',
                shn: 'တႅမ်ႈသႂ်ႇႁင်းၵူၺ်း',
              })}
            </button>
          </div>
        </div>
      ) : (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] overflow-hidden">
          {/* Header summary */}
          <div className="p-4 border-b border-black/8 dark:border-white/10 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] text-[#52605D] dark:text-[#9AA8A4]">
                  {active.serialNumber || 'ပုံစံ ၆၆/၆'}
                  {active.isSample ? ` · ${COPY.sampleTag[language]}` : ''}
                </p>
                <h2 className="text-base font-extrabold text-[#121C1A] dark:text-white leading-snug text-3d">
                  {active.title}
                </h2>
                <p className="text-xs text-[#52605D] dark:text-[#9AA8A4] leading-relaxed">
                  {masked
                    ? isEn
                      ? 'Address masked'
                      : 'နေရပ်လိပ်စာကို ယာယီဖုံးကွယ်ထားပါသည်'
                    : fullAddress || '—'}
                </p>
                {active.householdCode && (
                  <p className="text-[11px] font-mono tabular-nums text-[#73827F]">
                    UID: {masked ? '••••••••' : active.householdCode}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditingHeader({ ...active })}
                className="min-h-[38px] min-w-[38px] rounded-lg border border-[#DCE3E0] dark:border-[#243530] flex items-center justify-center text-[#52605D] dark:text-[#9AA8A4] shrink-0 cursor-pointer"
                aria-label="Edit info"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>

            {/* Stats & attached original scan links */}
            <div className="pt-2.5 border-t border-[#EEF2F0] dark:border-[#1E2E2A] grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[11px] text-[#73827F]">
                  {isEn ? 'Members' : 'စုစုပေါင်း'}
                </p>
                <p className="font-mono tabular-nums font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                  {active.members.length} {isEn ? '' : 'ဦး'}{' '}
                  <span className="font-normal text-[#52605D] dark:text-[#9AA8A4]">
                    (ကျား {maleCount} / မ {femaleCount})
                  </span>
                </p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <input
                  ref={frontScanRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAttachPage('front', f);
                  }}
                />
                <input
                  ref={backScanRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAttachPage('back', f);
                  }}
                />
                {active.frontPageBlobId ? (
                  <button
                    type="button"
                    onClick={() =>
                      onQuickShow({
                        type: 'blob',
                        title: `${active.title} — ${isEn ? 'Front' : 'အရှေ့'}`,
                        blobId: active.frontPageBlobId,
                        mimeType: active.frontPageMime,
                      })
                    }
                    className="text-[11px] font-medium text-[#0F5C4D] dark:text-[#5EC4AD] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileImage className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Front' : 'ရှေ့ပုံ'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => frontScanRef.current?.click()}
                    className="text-[11px] text-[#52605D] dark:text-[#9AA8A4] underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{isEn ? 'Front' : 'ရှေ့တွဲ'}</span>
                  </button>
                )}

                {active.backPageBlobId ? (
                  <button
                    type="button"
                    onClick={() =>
                      onQuickShow({
                        type: 'blob',
                        title: `${active.title} — ${isEn ? 'Back' : 'အနောက်'}`,
                        blobId: active.backPageBlobId,
                        mimeType: active.backPageMime,
                      })
                    }
                    className="text-[11px] font-medium text-[#0F5C4D] dark:text-[#5EC4AD] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileImage className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Back' : 'နောက်ပုံ'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => backScanRef.current?.click()}
                    className="text-[11px] text-[#52605D] dark:text-[#9AA8A4] underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{isEn ? 'Back' : 'နောက်တွဲ'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              {fullAddress && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(fullAddress, 'addr', isEn ? 'Address' : 'နေရပ်လိပ်စာ')
                  }
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-[#F6F8F7] dark:bg-[#1A2824] text-xs font-medium text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'addr' ? (
                    <Check className="w-3.5 h-3.5 text-[#0F5C4D] dark:text-[#5EC4AD]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isEn ? 'Copy Address' : 'လိပ်စာကူး'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onQuickShow({
                    type: 'household',
                    title: active.title,
                    subtitle: active.serialNumber,
                    household: active,
                    copyText: fullAddress,
                    copyLabel: isEn ? 'Copy Address' : 'လိပ်စာကူး',
                  })
                }
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Full Table / Print' : 'ဇယားပြ / ပရင့်'}</span>
              </button>
            </div>
          </div>

          {/* Search & Add member bar */}
          <div className="p-3 bg-[#F6F8F7] dark:bg-[#0F1815] border-b border-[#DCE3E0] dark:border-[#243530] flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#73827F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? 'Search member...' : 'အမည် ရှာရန်...'}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
              />
            </div>
            <button
              type="button"
              onClick={openAddMember}
              className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141F1C] border border-[#DCE3E0] dark:border-[#243530] text-xs font-medium text-[#0F5C4D] dark:text-[#5EC4AD] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isEn ? 'Add' : 'ထည့်'}</span>
            </button>
          </div>

          {/* Phone-first clean family member rows */}
          {filteredMembers.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#52605D] dark:text-[#9AA8A4]">
              {search.trim()
                ? isEn
                  ? 'No member matches your search.'
                  : 'ရှာဖွေမှုနှင့် ကိုက်ညီသူ မတွေ့ပါ။'
                : isEn
                ? 'No family members added yet.'
                : 'မိသားစုဝင် မထည့်ရသေးပါ။'}
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F0] dark:divide-[#1E2E2A]">
              {filteredMembers.map((m, i) => (
                <div key={m.id} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                        <span className="font-mono text-xs text-[#73827F] mr-1.5">{i + 1}.</span>
                        {m.fullName}
                      </p>
                      <p className="text-xs text-[#52605D] dark:text-[#9AA8A4]">
                        {m.relationship} · {m.gender}
                        {m.dateOfBirth
                          ? ` · ${masked ? '••-••-••••' : m.dateOfBirth}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditMember(m)}
                        className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[#EEF2F0] dark:hover:bg-[#1E2E2A] text-[#52605D] dark:text-[#9AA8A4] flex items-center justify-center cursor-pointer"
                        aria-label="Edit member"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMember(m.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-[#73827F] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                        aria-label="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {m.nrcNumber && (
                    <button
                      type="button"
                      onClick={() => handleCopy(m.nrcNumber, m.id, m.fullName)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#0F5C4D] dark:text-[#5EC4AD] cursor-pointer"
                    >
                      <span>{maskSensitiveNumber(m.nrcNumber, masked)}</span>
                      {copiedId === m.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  {(m.fatherName || m.motherName || m.occupation || m.notes) && (
                    <p className="text-[11px] text-[#73827F] dark:text-[#8A9995] leading-relaxed">
                      {[
                        [m.fatherName, m.motherName].filter(Boolean).join(' / '),
                        m.occupation,
                        m.notes,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Delete list footer */}
          <div className="px-4 py-3 bg-[#F6F8F7] dark:bg-[#0F1815] border-t border-[#DCE3E0] dark:border-[#243530] flex items-center justify-between gap-2 text-xs">
            <span className="text-[11px] text-[#73827F]">
              {isEn ? 'Delete this list?' : 'ဤဇယားကို ဖျက်ရန်'}
            </span>
            {confirmDeleteHh ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDeleteActiveHousehold}
                  className="min-h-[34px] px-3 rounded-lg bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
                >
                  {isEn ? 'Confirm' : 'ဖျက်မည်'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteHh(false)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#141F1C] border border-[#DCE3E0] dark:border-[#243530] text-xs cursor-pointer"
                >
                  {isEn ? 'No' : 'မဖျက်'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteHh(true)}
                className="text-xs text-[#DC2626] dark:text-red-400 font-medium cursor-pointer"
              >
                {isEn ? 'Delete List' : 'ဇယားဖျက်'}
              </button>
            )}
          </div>
        </div>
        </div>
      )}

      {/* Header Edit Bottom Sheet */}
      {editingHeader && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#141F1C] w-full max-w-[430px] max-h-[88dvh] rounded-t-3xl border-t border-x border-[#DCE3E0] dark:border-[#243530] flex flex-col overflow-hidden pb-safe">
            <div className="w-10 h-1 bg-[#CFD8D4] dark:bg-[#2E443E] rounded-full mx-auto mt-2.5 shrink-0" />
            <div className="px-5 py-3.5 border-b border-[#DCE3E0] dark:border-[#243530] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                {isEn ? 'Household Info' : 'အိမ်ထောင်စုစာရင်း အချက်အလက်'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingHeader(null)}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveHeader} className="overflow-y-auto p-5 space-y-3">
              <div>
                <label className={labelCls}>{isEn ? 'List Title *' : 'စာရင်းအမည် *'}</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={editingHeader.title}
                  onChange={(e) => setEditingHeader({ ...editingHeader, title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Serial No.' : 'ပုံစံအမှတ်စဉ်'}</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editingHeader.serialNumber}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, serialNumber: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>UID</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editingHeader.householdCode}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, householdCode: e.target.value })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Region / State' : 'တိုင်း/ပြည်နယ်'}</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editingHeader.region}
                    onChange={(e) => setEditingHeader({ ...editingHeader, region: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'Township' : 'မြို့နယ်'}</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editingHeader.township}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, township: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Ward' : 'ရပ်ကွက်/ကျေးရွာ'}</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editingHeader.wardOrVillage}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, wardOrVillage: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'House No.' : 'အိမ်အမှတ်'}</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editingHeader.houseNumber}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, houseNumber: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>{isEn ? 'Street' : 'လမ်းအမည်'}</label>
                <input
                  type="text"
                  maxLength={160}
                  value={editingHeader.streetAddress}
                  onChange={(e) =>
                    setEditingHeader({ ...editingHeader, streetAddress: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Issue Date' : 'ထုတ်ပေးရက်'}</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={editingHeader.issueDate}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, issueDate: e.target.value })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'Office' : 'ထုတ်ပေးရုံး'}</label>
                  <input
                    type="text"
                    maxLength={240}
                    value={editingHeader.issuingOffice}
                    onChange={(e) =>
                      setEditingHeader({ ...editingHeader, issuingOffice: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingHeader(null)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-sm font-medium text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'မလုပ်တော့'}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0F5C4D] text-white text-sm font-semibold cursor-pointer"
                >
                  {isEn ? 'Save' : 'သိမ်းမည်'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Edit Bottom Sheet */}
      {memberModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#141F1C] w-full max-w-[430px] max-h-[88dvh] rounded-t-3xl border-t border-x border-[#DCE3E0] dark:border-[#243530] flex flex-col overflow-hidden pb-safe">
            <div className="w-10 h-1 bg-[#CFD8D4] dark:bg-[#2E443E] rounded-full mx-auto mt-2.5 shrink-0" />
            <div className="px-5 py-3.5 border-b border-[#DCE3E0] dark:border-[#243530] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                {editingMemberId
                  ? isEn
                    ? 'Edit Member'
                    : 'မိသားစုဝင် ပြင်ဆင်ရန်'
                  : isEn
                  ? 'Add Member'
                  : 'မိသားစုဝင် ထည့်ရန်'}
              </h2>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMember} className="overflow-y-auto p-5 space-y-3">
              <div>
                <label className={labelCls}>{isEn ? 'Full Name *' : 'အမည် *'}</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={memberForm.fullName}
                  onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Relation' : 'တော်စပ်ပုံ'}</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={memberForm.relationship}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, relationship: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'Sex' : 'ကျား/မ'}</label>
                  <select
                    value={memberForm.gender}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, gender: e.target.value as 'ကျား' | 'မ' })
                    }
                    className={inputCls}
                  >
                    <option value="ကျား">ကျား</option>
                    <option value="မ">မ</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'DOB' : 'မွေးသက္ကရာဇ်'}</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={memberForm.dateOfBirth}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, dateOfBirth: e.target.value })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'NRC' : 'မှတ်ပုံတင်'}</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={memberForm.nrcNumber}
                    onChange={(e) => setMemberForm({ ...memberForm, nrcNumber: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Father' : 'အဘအမည်'}</label>
                  <input
                    type="text"
                    maxLength={160}
                    value={memberForm.fatherName}
                    onChange={(e) => setMemberForm({ ...memberForm, fatherName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'Mother' : 'အမိအမည်'}</label>
                  <input
                    type="text"
                    maxLength={160}
                    value={memberForm.motherName}
                    onChange={(e) => setMemberForm({ ...memberForm, motherName: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? 'Race / Rel.' : 'လူမျိုး/ဘာသာ'}</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={memberForm.raceReligion}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, raceReligion: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? 'Occupation' : 'အလုပ်အကိုင်'}</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={memberForm.occupation}
                    onChange={(e) => setMemberForm({ ...memberForm, occupation: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>{isEn ? 'Notes' : 'မှတ်ချက်'}</label>
                <input
                  type="text"
                  maxLength={200}
                  value={memberForm.notes}
                  onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-sm font-medium text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'မလုပ်တော့'}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0F5C4D] text-white text-sm font-semibold cursor-pointer"
                >
                  {isEn ? 'Save' : 'သိမ်းမည်'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
