import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Plus,
  ScanText,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Language, NrcCardType, NrcRecord, QuickShowPayload } from '../types/vault';
import { MYANMAR_NRC_REGIONS } from '../data/nrcCatalog';
import { NrcVisualCard } from './NrcVisualCard';
import { tr } from '../lib/i18n';
import {
  blobToDataUrl,
  createId,
  deleteBlob,
  deleteLocalPortrait,
  saveBlob,
  saveLocalPortrait,
} from '../lib/vaultStorage';
import {
  analyzeDocumentFile,
  DocumentApiError,
  inferMimeType,
  isSupportedFile,
  SUPPORTED_FILE_ACCEPT,
} from '../lib/apiClient';

interface NrcManagerViewProps {
  nrcs: NrcRecord[];
  language: Language;
  masked: boolean;
  onSaveNrc: (record: NrcRecord) => void;
  onDeleteNrc: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onQuickShow: (payload: QuickShowPayload) => void;
  onToast: (message: string) => void;
}

const EMPTY_FORM = (): Omit<NrcRecord, 'id' | 'updatedAt'> => ({
  label: 'ကိုယ်ပိုင်',
  fullName: '',
  fullNameEn: '',
  nrcNumber: '',
  nrcNumberEn: '',
  cardType: 'citizen',
  fatherName: '',
  dateOfBirth: '',
  race: 'ဗမာ',
  religion: 'ဗုဒ္ဓ',
  bloodType: '',
  height: '',
  occupation: '',
  distinguishingMarks: '',
  address: '',
  issueDate: '',
  serialNo: '',
  portraitUrl: undefined,
  frontImageBlobId: undefined,
  backImageBlobId: undefined,
  isPrimary: false,
  isSample: false,
});

const inputCls =
  'w-full h-11 px-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#0D1412] text-sm text-[#121C1A] dark:text-[#ECF1EF] placeholder:text-[#73827F]';
const labelCls = 'block text-xs font-medium text-[#52605D] dark:text-[#9AA8A4] mb-1';

export function NrcManagerView({
  nrcs,
  language,
  masked,
  onSaveNrc,
  onDeleteNrc,
  onSetPrimary,
  onQuickShow,
  onToast,
}: NrcManagerViewProps) {
  const isEn = language === 'en';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [regionCode, setRegionCode] = useState('၁၂');
  const [townshipMy, setTownshipMy] = useState('မရက');
  const [typeBracket, setTypeBracket] = useState<'နိုင်' | 'ဧည့်' | 'ပြု'>('နိုင်');
  const [digits, setDigits] = useState('');

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const scanInputRef = useRef<HTMLInputElement | null>(null);
  const frontInputRef = useRef<HTMLInputElement | null>(null);
  const backInputRef = useRef<HTMLInputElement | null>(null);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  const selectedRegion =
    MYANMAR_NRC_REGIONS.find((r) => r.codeMy === regionCode) ?? MYANMAR_NRC_REGIONS[11];

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM(), isPrimary: nrcs.length === 0 });
    setDigits('');
    setScanError(null);
    setIsModalOpen(true);
  };

  const openEdit = (record: NrcRecord) => {
    setEditingId(record.id);
    setForm({
      label: record.label,
      fullName: record.fullName,
      fullNameEn: record.fullNameEn || '',
      nrcNumber: record.nrcNumber,
      nrcNumberEn: record.nrcNumberEn || '',
      cardType: record.cardType,
      fatherName: record.fatherName,
      dateOfBirth: record.dateOfBirth,
      race: record.race,
      religion: record.religion,
      bloodType: record.bloodType,
      height: record.height,
      occupation: record.occupation,
      distinguishingMarks: record.distinguishingMarks,
      address: record.address,
      issueDate: record.issueDate,
      serialNo: record.serialNo || '',
      portraitUrl: record.portraitUrl,
      frontImageBlobId: record.frontImageBlobId,
      backImageBlobId: record.backImageBlobId,
      isPrimary: Boolean(record.isPrimary),
      isSample: false,
    });
    setScanError(null);
    setIsModalOpen(true);
  };

  const applyNrcBuilder = () => {
    const cleanDigits = digits.trim();
    if (!cleanDigits) return;
    const tObj = selectedRegion.townships.find((t) => t.my === townshipMy);
    const typeEn = typeBracket === 'နိုင်' ? 'N' : typeBracket === 'ဧည့်' ? 'AC' : 'NC';
    const cardType: NrcCardType =
      typeBracket === 'နိုင်' ? 'citizen' : typeBracket === 'ဧည့်' ? 'associate' : 'naturalized';

    const myBuilt = `${selectedRegion.codeMy}/${townshipMy}(${typeBracket})${cleanDigits}`;
    const enDigits = cleanDigits.replace(/[၀-၉]/g, (d) =>
      String(d.charCodeAt(0) - '၀'.charCodeAt(0))
    );
    const enBuilt = tObj ? `${selectedRegion.codeEn}/${tObj.en}(${typeEn})${enDigits}` : '';

    setForm((prev) => ({
      ...prev,
      nrcNumber: myBuilt,
      nrcNumberEn: enBuilt || prev.nrcNumberEn,
      cardType,
    }));
  };

  const handleScanFile = async (file: File) => {
    if (!isSupportedFile(file)) {
      setScanError(
        isEn
          ? 'Please select an image (JPG/PNG/WEBP) or PDF/DOCX file.'
          : 'ပုံဖိုင် (JPG/PNG/WEBP) သို့မဟုတ် PDF/DOCX ဖိုင်ကို ရွေးချယ်ပေးပါ။'
      );
      return;
    }

    setIsScanning(true);
    setScanError(null);
    try {
      const mime = inferMimeType(file);
      const analysis = await analyzeDocumentFile(file, file.name, mime, {
        language,
        hint: 'nrc',
      });

      let frontBlobId = form.frontImageBlobId;
      if (mime.startsWith('image/') || mime === 'application/pdf') {
        frontBlobId = createId('nrc-front');
        await saveBlob(frontBlobId, file);
      }

      const d = analysis.nrcDraft;
      if (d) {
        const normalizedType: NrcCardType =
          d.cardType === 'associate'
            ? 'associate'
            : d.cardType === 'naturalized'
            ? 'naturalized'
            : 'citizen';

        setForm((prev) => ({
          ...prev,
          fullName: d.fullName || prev.fullName,
          nrcNumber: d.nrcNumber || prev.nrcNumber,
          fatherName: d.fatherName || prev.fatherName,
          dateOfBirth: d.dateOfBirth || prev.dateOfBirth,
          race: d.race || prev.race,
          religion: d.religion || prev.religion,
          bloodType: d.bloodType || prev.bloodType,
          height: d.height || prev.height,
          occupation: d.occupation || prev.occupation,
          distinguishingMarks: d.distinguishingMarks || prev.distinguishingMarks,
          address: d.address || prev.address,
          issueDate: d.issueDate || prev.issueDate,
          cardType: normalizedType,
          frontImageBlobId: frontBlobId,
        }));
        onToast(
          isEn
            ? 'Extracted NRC details — please verify before saving.'
            : 'မှတ်ပုံတင်အချက်အလက်များ ထုတ်ယူပြီးပါပြီ။ စစ်ဆေးပြီး သိမ်းနိုင်ပါသည်။'
        );
      } else {
        setForm((prev) => ({ ...prev, frontImageBlobId: frontBlobId }));
        setScanError(
          isEn
            ? 'Could not detect clear NRC fields. File was attached for manual entry.'
            : 'မှတ်ပုံတင်အချက်အလက် ရှင်းလင်းစွာ မတွေ့ပါ။ ဖိုင်ကိုတွဲပေးထားသဖြင့် ကိုယ်တိုင်ဖြည့်နိုင်ပါသည်။'
        );
      }
    } catch (err) {
      if (err instanceof DocumentApiError) {
        setScanError(isEn ? err.message : err.messageMy);
      } else {
        setScanError(
          isEn ? 'Unable to scan right now.' : 'ယခုအချိန်တွင် ဖတ်ရှုမရပါ။ ထပ်မံကြိုးစားပေးပါ။'
        );
      }
    } finally {
      setIsScanning(false);
      if (scanInputRef.current) scanInputRef.current.value = '';
    }
  };

  const handleAttachSide = async (side: 'front' | 'back', file: File) => {
    const id = createId(`nrc-${side}`);
    await saveBlob(id, file);
    setForm((prev) => ({
      ...prev,
      ...(side === 'front' ? { frontImageBlobId: id } : { backImageBlobId: id }),
    }));
    onToast(
      side === 'front'
        ? isEn
          ? 'Front photo attached'
          : 'အရှေ့ဘက်ပုံ တွဲပြီးပါပြီ'
        : isEn
        ? 'Back photo attached'
        : 'အနောက်ဘက်ပုံ တွဲပြီးပါပြီ'
    );
  };

  const handlePortraitUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const dataUrl = await blobToDataUrl(file);
    setForm((prev) => ({ ...prev, portraitUrl: dataUrl }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.nrcNumber.trim()) return;
    const id = editingId || createId('nrc');
    if (form.portraitUrl && form.portraitUrl.startsWith('data:')) {
      saveLocalPortrait(id, form.portraitUrl);
    }
    const record: NrcRecord = {
      ...form,
      id,
      fullName: form.fullName.trim().slice(0, 160),
      nrcNumber: form.nrcNumber.trim().slice(0, 80),
      isSample: false,
      updatedAt: new Date().toISOString(),
    };
    onSaveNrc(record);
    setIsModalOpen(false);
    onToast(
      editingId
        ? isEn
          ? 'NRC updated'
          : 'မှတ်ပုံတင် ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ'
        : isEn
        ? 'NRC saved securely'
        : 'မှတ်ပုံတင်အသစ် သိမ်းဆည်းပြီးပါပြီ'
    );
  };

  const handleConfirmDelete = async (record: NrcRecord) => {
    if (record.frontImageBlobId) await deleteBlob(record.frontImageBlobId).catch(() => {});
    if (record.backImageBlobId) await deleteBlob(record.backImageBlobId).catch(() => {});
    deleteLocalPortrait(record.id);
    onDeleteNrc(record.id);
    setConfirmDeleteId(null);
    onToast(isEn ? 'NRC card removed' : 'မှတ်ပုံတင်ကို ဖျက်ပြီးပါပြီ');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-[#121C1A] dark:text-white text-3d-hero">
            {tr(language, {
              my: 'မှတ်ပုံတင်ကတ်များ',
              en: 'NRC Cards',
              blk: 'မတ်ပုံတင်ကတ်ဖုံႏ',
              shn: 'မၢႆၾၢင်ၵူၼ်းမိူင်း',
            })}
          </h1>
          <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
            {tr(language, {
              my: 'ကိုယ်ပိုင်နှင့် မိသားစုဝင် မှတ်ပုံတင်များ။',
              en: 'Personal & family IDs synced to Google.',
              blk: 'နမ်းပဲင်ႏတွမ်ႏ လမ်းသားမတ်ပုံတင်ဖုံႏ။',
              shn: 'မၢႆၾၢင်သုၼ်ႇတူဝ် လႄႈ ၼႃႈႁိူၼ်း။',
            })}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="btn-3d min-h-[42px] px-3.5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer text-3d-white"
        >
          <Plus className="w-4 h-4" />
          <span>
            {tr(language, {
              my: 'အသစ်ထည့်',
              en: 'Add NRC',
              blk: 'သော့ꩻတသာ',
              shn: 'သႂ်ႇမႂ်ႇ',
            })}
          </span>
        </button>
      </div>

      {/* Empty state */}
      {nrcs.length === 0 ? (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'သိမ်းဆည်းထားသော မှတ်ပုံတင် မရှိသေးပါ',
                en: 'No NRC cards saved yet',
                blk: 'မတ်ပုံတင် အဲဉ်ထဝ်းဒွိုန်း',
                shn: 'ပႆႇမီးမၢႆၾၢင်ဢၼ်သိမ်းဝႆႉၶႃႈ',
              })}
            </p>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
              {tr(language, {
                my: 'ဓာတ်ပုံတင်၍ AI ဖြင့် အလိုအလျောက်ဖတ်ထည့်နိုင်သလို မြို့နယ်ကုဒ်ရွေး၍ ကိုယ်တိုင်လည်း ထည့်နိုင်ပါသည်။',
                en: 'Scan a photo with AI or type manually with the Myanmar township code builder.',
                blk: 'ဒင်ႏပုံႏဖတ်တွမ်ႏ AI လꩻ၊ တဲမ်းသော့ꩻနမ်းတဲ့ လꩻဒျာႏသွူ။',
                shn: 'တၢင်ႇၶႅပ်းႁၢင်ႈသေ ဢၢၼ်ႇတင်း AI ဢမ်ႇၼၼ် တႅမ်ႈသႂ်ႇႁင်းၵူၺ်းလႆႈၶႃႈ။',
              })}
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="btn-3d min-h-[44px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer text-3d-white"
            >
              <Plus className="w-4 h-4" />
              <span>
                {tr(language, {
                  my: 'ပထမဆုံး မှတ်ပုံတင်ထည့်ရန်',
                  en: 'Add First NRC',
                  blk: 'သော့ꩻမတ်ပုံတင်အရီးသွတ်ꩻ',
                  shn: 'သႂ်ႇမၢႆၾၢင်ဢွၼ်တၢင်းသုတ်း',
                })}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {nrcs.map((record) => (
            <div
              key={record.id}
              className="bg-white/90 dark:bg-[#101E1A]/90 border border-black/8 dark:border-white/10 rounded-2xl p-3.5 space-y-2.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#52605D] dark:text-[#9AA8A4] px-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] truncate">
                    {record.label}
                  </span>
                  {record.isPrimary && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0F5C4D] dark:text-[#5EC4AD] font-medium whitespace-nowrap">
                        {isEn ? 'Primary' : 'ပင်မ'}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!record.isPrimary && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetPrimary(record.id);
                        onToast(isEn ? 'Set as primary' : 'ပင်မကတ် သတ်မှတ်ပြီးပါပြီ');
                      }}
                      className="min-h-[34px] px-2 rounded-lg hover:bg-[#EEF2F0] dark:hover:bg-[#1E2E2A] text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Pin' : 'ပင်မ'}</span>
                    </button>
                  )}

                  {confirmDeleteId === record.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(record)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
                      >
                        {isEn ? 'Delete' : 'ဖျက်'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2 rounded-lg bg-[#EEF2F0] dark:bg-[#1E2E2A] text-xs text-[#121C1A] dark:text-[#ECF1EF] cursor-pointer"
                      >
                        {isEn ? 'No' : 'မဖျက်'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(record.id)}
                      className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-[#73827F] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                      aria-label={isEn ? 'Delete card' : 'ကတ်ဖျက်ရန်'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <NrcVisualCard
                record={record}
                language={language}
                masked={masked}
                hasScannedPhotos={Boolean(record.frontImageBlobId || record.backImageBlobId)}
                onCopy={(_, label) =>
                  onToast(`${label} ${isEn ? 'copied' : 'ကူးယူပြီးပါပြီ'}`)
                }
                onEdit={() => openEdit(record)}
                onQuickShow={() =>
                  onQuickShow({
                    type: 'nrc',
                    title: `${record.fullName} — ${isEn ? 'NRC' : 'မှတ်ပုံတင်'}`,
                    subtitle: record.nrcNumber,
                    nrc: record,
                    copyText: record.nrcNumber,
                    copyLabel: isEn ? 'Copy NRC' : 'နံပါတ်ကူး',
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Bottom Sheet Add / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#141F1C] w-full max-w-[430px] max-h-[90dvh] rounded-t-3xl border-t border-x border-[#DCE3E0] dark:border-[#243530] flex flex-col overflow-hidden pb-safe">
            <div className="w-10 h-1 bg-[#CFD8D4] dark:bg-[#2E443E] rounded-full mx-auto mt-2.5 shrink-0" />
            <div className="px-5 py-3.5 border-b border-[#DCE3E0] dark:border-[#243530] flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                {editingId
                  ? isEn
                    ? 'Edit NRC Card'
                    : 'မှတ်ပုံတင် ပြင်ဆင်ရန်'
                  : isEn
                  ? 'Add NRC Card'
                  : 'မှတ်ပုံတင်အသစ် ထည့်ရန်'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#EEF2F0] dark:hover:bg-[#1E2E2A] flex items-center justify-center text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
              {/* AI Scan button */}
              <div className="p-3.5 rounded-xl bg-[#E6F1EE] dark:bg-[#16332B] border border-[#0F5C4D]/25 space-y-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#0F5C4D] dark:text-[#8EE0CB]">
                    {isEn ? 'Auto-fill from photo / PDF' : 'ဓာတ်ပုံ / PDF မှ AI ဖြင့် ဖတ်ထည့်ရန်'}
                  </p>
                  <p className="text-[11px] text-[#2E574E] dark:text-[#A8CFC5]">
                    {isEn
                      ? 'Upload a scan to extract NRC details automatically.'
                      : 'မှတ်ပုံတင်ပုံတင်ပြီး အချက်အလက်များ အလိုအလျောက်ဖြည့်ပါ။'}
                  </p>
                </div>
                <input
                  ref={scanInputRef}
                  type="file"
                  accept={SUPPORTED_FILE_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleScanFile(f);
                  }}
                />
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => scanInputRef.current?.click()}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#0F5C4D] hover:bg-[#0B463B] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isScanning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ScanText className="w-4 h-4" />
                  )}
                  <span>
                    {isScanning
                      ? isEn
                        ? 'Scanning...'
                        : 'ဖတ်ရှုနေပါသည်...'
                      : isEn
                      ? 'Choose Photo / PDF'
                      : 'ဓာတ်ပုံ / PDF ရွေးရန်'}
                  </span>
                </button>
              </div>

              {scanError && (
                <p className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-3 py-2.5">
                  {scanError}
                </p>
              )}

              {/* Quick NRC builder */}
              <div className="p-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0D1412] border border-[#DCE3E0] dark:border-[#243530] space-y-2">
                <p className="text-[11px] font-medium text-[#52605D] dark:text-[#9AA8A4]">
                  {isEn ? 'NRC Number Builder' : 'မှတ်ပုံတင်အမှတ် အမြန်တွဲဆက်ရန်'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={regionCode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setRegionCode(next);
                      const found = MYANMAR_NRC_REGIONS.find((r) => r.codeMy === next);
                      if (found && found.townships[0]) setTownshipMy(found.townships[0].my);
                    }}
                    className="h-10 px-2 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
                  >
                    {MYANMAR_NRC_REGIONS.map((r) => (
                      <option key={r.codeMy} value={r.codeMy}>
                        {r.codeMy}/ {r.nameMy}
                      </option>
                    ))}
                  </select>
                  <select
                    value={townshipMy}
                    onChange={(e) => setTownshipMy(e.target.value)}
                    className="h-10 px-2 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
                  >
                    {selectedRegion.townships.map((t) => (
                      <option key={t.my} value={t.my}>
                        {t.my} ({t.labelMy})
                      </option>
                    ))}
                  </select>
                  <select
                    value={typeBracket}
                    onChange={(e) =>
                      setTypeBracket(e.target.value as 'နိုင်' | 'ဧည့်' | 'ပြု')
                    }
                    className="h-10 px-2 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
                  >
                    <option value="နိုင်">(နိုင်)</option>
                    <option value="ဧည့်">(ဧည့်)</option>
                    <option value="ပြု">(ပြု)</option>
                  </select>
                  <input
                    type="text"
                    value={digits}
                    onChange={(e) => setDigits(e.target.value)}
                    placeholder="၁၂၃၄၅၆"
                    className="h-10 px-2.5 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs font-mono text-[#121C1A] dark:text-[#ECF1EF]"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyNrcBuilder}
                  className="w-full h-9 rounded-lg bg-[#121C1A] dark:bg-[#1E2E2A] text-white text-xs font-medium cursor-pointer"
                >
                  {isEn ? 'Apply Number' : 'နံပါတ်ထည့်မည်'}
                </button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>{isEn ? 'Tag' : 'အမည်တပ်'}</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={form.label}
                      onChange={(e) => setForm({ ...form, label: e.target.value })}
                      placeholder="ကိုယ်ပိုင်"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{isEn ? 'Card Type' : 'အမျိုးအစား'}</label>
                    <select
                      value={form.cardType}
                      onChange={(e) =>
                        setForm({ ...form, cardType: e.target.value as NrcCardType })
                      }
                      className={inputCls}
                    >
                      <option value="citizen">ပန်းရောင် (နိုင်)</option>
                      <option value="associate">အစိမ်း (ဧည့်)</option>
                      <option value="naturalized">အပြာ (ပြု)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>
                    {isEn ? 'NRC Number (Myanmar) *' : 'မှတ်ပုံတင်အမှတ် (မြန်မာ) *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.nrcNumber}
                    onChange={(e) => setForm({ ...form, nrcNumber: e.target.value })}
                    placeholder="၁၂/မရက(နိုင်)၁၄၈၂၉၃"
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    {isEn ? 'NRC Number (English)' : 'မှတ်ပုံတင်အမှတ် (အင်္ဂလိပ်)'}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.nrcNumberEn || ''}
                    onChange={(e) => setForm({ ...form, nrcNumberEn: e.target.value })}
                    placeholder="12/MaYaKa(N)148293"
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div>
                  <label className={labelCls}>{isEn ? 'Full Name *' : 'အမည် (မြန်မာ) *'}</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    {isEn ? 'Full Name (English)' : 'အမည် (အင်္ဂလိပ်)'}
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={form.fullNameEn || ''}
                    onChange={(e) => setForm({ ...form, fullNameEn: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>{isEn ? "Father's Name" : 'အဘအမည်'}</label>
                    <input
                      type="text"
                      maxLength={160}
                      value={form.fatherName}
                      onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{isEn ? 'Date of Birth' : 'မွေးသက္ကရာဇ်'}</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      placeholder="၁၄-၀၅-၁၉၉၂"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>{isEn ? 'Race' : 'လူမျိုး'}</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={form.race}
                      onChange={(e) => setForm({ ...form, race: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{isEn ? 'Religion' : 'ဘာသာ'}</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={form.religion}
                      onChange={(e) => setForm({ ...form, religion: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>{isEn ? 'Height' : 'အရပ်'}</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={form.height}
                      onChange={(e) => setForm({ ...form, height: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{isEn ? 'Blood Type' : 'သွေးအုပ်စု'}</label>
                    <input
                      type="text"
                      maxLength={20}
                      value={form.bloodType}
                      onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
                      placeholder="O (+)"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>{isEn ? 'Occupation' : 'အလုပ်အကိုင်'}</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{isEn ? 'Issue Date' : 'ထုတ်ပေးရက်'}</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={form.issueDate}
                      onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>{isEn ? 'Marks' : 'ထင်ရှားသည့်အမှတ်အသား'}</label>
                  <input
                    type="text"
                    maxLength={200}
                    value={form.distinguishingMarks}
                    onChange={(e) =>
                      setForm({ ...form, distinguishingMarks: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>{isEn ? 'Address' : 'နေရပ်လိပ်စာ'}</label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full p-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#0D1412] text-sm text-[#121C1A] dark:text-[#ECF1EF] resize-none"
                  />
                </div>
              </div>

              {/* Photo attachments */}
              <div className="pt-2 border-t border-[#DCE3E0] dark:border-[#243530] space-y-2">
                <p className="text-[11px] font-medium text-[#52605D] dark:text-[#9AA8A4]">
                  {isEn ? 'Attach Photos (saved on this phone)' : 'ဓာတ်ပုံများ တွဲထည့်ရန် (ဖုန်းထဲတွင် သိမ်းမည်)'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    ref={portraitInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePortraitUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => portraitInputRef.current?.click()}
                    className="min-h-[42px] px-2 rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-[11px] font-medium text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {form.portraitUrl ? (
                      <Check className="w-3.5 h-3.5 text-[#0F5C4D] dark:text-[#5EC4AD]" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    <span>{isEn ? 'Portrait' : 'လိုင်စင်ပုံ'}</span>
                  </button>

                  <input
                    ref={frontInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAttachSide('front', f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => frontInputRef.current?.click()}
                    className="min-h-[42px] px-2 rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-[11px] font-medium text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {form.frontImageBlobId ? (
                      <Check className="w-3.5 h-3.5 text-[#0F5C4D] dark:text-[#5EC4AD]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isEn ? 'Front' : 'အရှေ့ပုံ'}</span>
                  </button>

                  <input
                    ref={backInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAttachSide('back', f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => backInputRef.current?.click()}
                    className="min-h-[42px] px-2 rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-[11px] font-medium text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {form.backImageBlobId ? (
                      <Check className="w-3.5 h-3.5 text-[#0F5C4D] dark:text-[#5EC4AD]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isEn ? 'Back' : 'အနောက်ပုံ'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2 sticky bottom-0 bg-white dark:bg-[#141F1C] pb-1">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-sm font-medium text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'မလုပ်တော့'}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-sm font-semibold cursor-pointer"
                >
                  {isEn ? 'Save' : 'သိမ်းဆည်းမည်'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
