import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Presentation,
  RefreshCw,
  ScanText,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  DocumentCategory,
  HouseholdMember,
  HouseholdRecord,
  Language,
  NrcCardType,
  NrcRecord,
  QaMessage,
  QuickShowPayload,
  VaultDocument,
} from '../types/vault';
import { formatBytes, getFileKindLabel } from '../data/nrcCatalog';
import { formatShortDate, getCategoryLabel, tr } from '../lib/i18n';
import { createId, deleteBlob, getBlob, saveBlob } from '../lib/vaultStorage';
import {
  analyzeDocumentFile,
  askDocumentQuestion,
  DocumentApiError,
  inferMimeType,
  isSupportedFile,
  SUPPORTED_FILE_ACCEPT,
} from '../lib/apiClient';

interface DocumentAnalyzerViewProps {
  docs: VaultDocument[];
  language: Language;
  pendingFile?: File | null;
  onConsumePendingFile?: () => void;
  onAddDoc: (doc: VaultDocument) => void;
  onUpdateDoc: (doc: VaultDocument) => void;
  onDeleteDoc: (id: string) => void;
  onImportNrc: (record: NrcRecord) => void;
  onImportHousehold: (record: HouseholdRecord) => void;
  onQuickShow: (payload: QuickShowPayload) => void;
  onToast: (message: string) => void;
}

const CATEGORIES: Array<'all' | DocumentCategory> = [
  'all',
  'nrc',
  'household',
  'passport',
  'license',
  'certificate',
  'other',
];

function FileTypeIcon({ mimeType, fileName }: { mimeType: string; fileName: string }) {
  const kind = getFileKindLabel(mimeType, fileName);
  if (kind === 'XLSX') return <FileSpreadsheet className="w-5 h-5 text-[#0F5C4D] dark:text-[#5EC4AD]" />;
  if (kind === 'PPTX') return <Presentation className="w-5 h-5 text-[#B45309] dark:text-amber-400" />;
  if (kind === 'IMAGE') return <ImageIcon className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />;
  if (kind === 'PDF') return <FileText className="w-5 h-5 text-[#9A2F4A] dark:text-rose-400" />;
  return <FileText className="w-5 h-5 text-[#52605D] dark:text-[#9AA8A4]" />;
}

export function DocumentAnalyzerView({
  docs,
  language,
  pendingFile,
  onConsumePendingFile,
  onAddDoc,
  onUpdateDoc,
  onDeleteDoc,
  onImportNrc,
  onImportHousehold,
  onQuickShow,
  onToast,
}: DocumentAnalyzerViewProps) {
  const isEn = language === 'en';
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocumentCategory>('all');
  const [search, setSearch] = useState('');
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [askingId, setAskingId] = useState<string | null>(null);
  const [qaError, setQaError] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hasLocalBlob, setHasLocalBlob] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const qaEndRef = useRef<HTMLDivElement | null>(null);

  const activeDoc = selectedId ? docs.find((d) => d.id === selectedId) ?? null : null;

  const filteredDocs = docs.filter((d) => {
    if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      (d.analysis?.summary || '').toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    async function load() {
      if (!activeDoc) {
        setPreviewUrl(null);
        setHasLocalBlob(false);
        return;
      }
      try {
        const blob = await getBlob(activeDoc.blobId);
        if (cancelled || !blob) {
          setPreviewUrl(null);
          setHasLocalBlob(false);
          return;
        }
        url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setHasLocalBlob(true);
      } catch {
        if (!cancelled) {
          setPreviewUrl(null);
          setHasLocalBlob(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [activeDoc?.id, activeDoc?.blobId]);

  const runAnalysisForDoc = async (doc: VaultDocument, fileBlob?: Blob) => {
    setAnalyzingId(doc.id);
    setAnalysisError(null);
    try {
      const blob = fileBlob ?? (await getBlob(doc.blobId));
      if (!blob) throw new Error('FILE_NOT_FOUND_LOCALLY');
      const analysis = await analyzeDocumentFile(blob, doc.fileName, doc.mimeType, {
        language,
        hint:
          doc.category === 'nrc'
            ? 'nrc'
            : doc.category === 'household'
            ? 'household'
            : 'general',
      });
      const updated: VaultDocument = {
        ...doc,
        title: (analysis.title || doc.title).slice(0, 180),
        category: analysis.category || doc.category,
        analysis,
      };
      onUpdateDoc(updated);
      onToast(
        isEn
          ? 'Document analysis complete.'
          : 'စာရွက်စာတမ်း ခွဲခြမ်းစိတ်ဖြာမှု ပြီးဆုံးပါပြီ။'
      );
    } catch (err) {
      if (err instanceof DocumentApiError) {
        setAnalysisError(isEn ? err.message : err.messageMy);
      } else if (err instanceof Error && err.message === 'FILE_NOT_FOUND_LOCALLY') {
        setAnalysisError(
          isEn
            ? 'Original binary file is only on the phone where it was uploaded. Re-upload to re-analyze.'
            : 'မူရင်းဖိုင်သည် တင်ထားခဲ့သော ဖုန်းထဲတွင်သာ ရှိပါသည်။ ပြန်ဖတ်ရန် ဖိုင်ကို ပြန်တင်ပေးပါ။'
        );
      } else {
        setAnalysisError(
          isEn
            ? 'Could not analyze right now. Please try again.'
            : 'ခွဲခြမ်းစိတ်ဖြာရာတွင် အမှားအယွင်းဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားပေးပါ။'
        );
      }
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadError(null);
    const file = files[0];
    if (!isSupportedFile(file)) {
      setUploadError(
        isEn
          ? 'Supported formats: PDF (.pdf), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), JPG, PNG, WEBP.'
          : 'PDF (.pdf)၊ Word (.docx)၊ Excel (.xlsx)၊ PowerPoint (.pptx) နှင့် ပုံဖိုင်များသာ တင်နိုင်ပါသည်။'
      );
      return;
    }

    if (file.size > 40 * 1024 * 1024) {
      setUploadError(
        isEn ? 'Maximum file size is 40 MB.' : 'အများဆုံး 40 MB အထိသာ တင်နိုင်ပါသည်။'
      );
      return;
    }

    const mimeType = inferMimeType(file);
    const blobId = createId('doc-blob');
    await saveBlob(blobId, file);

    const cleanTitle = (file.name.replace(/\.[^/.]+$/, '') || file.name).slice(0, 180);
    const newDoc: VaultDocument = {
      id: createId('doc'),
      blobId,
      fileName: file.name.slice(0, 200),
      mimeType: mimeType.slice(0, 140),
      sizeBytes: file.size,
      title: cleanTitle,
      category: 'other',
      notes: '',
      uploadedAt: new Date().toISOString(),
      qaHistory: [],
    };

    onAddDoc(newDoc);
    setSelectedId(newDoc.id);
    setCategoryFilter('all');
    setAnalysisError(null);
    setQaError(null);

    if (autoAnalyze) {
      await runAnalysisForDoc(newDoc, file);
    } else {
      onToast(isEn ? 'File saved.' : 'ဖိုင်ကို သိမ်းဆည်းပြီးပါပြီ။');
    }
  };

  useEffect(() => {
    if (pendingFile) {
      handleUploadFiles([pendingFile]);
      onConsumePendingFile?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFile]);

  const handleAsk = async (promptText?: string) => {
    if (!activeDoc) return;
    const q = (promptText ?? question).trim();
    if (!q || askingId) return;

    setAskingId(activeDoc.id);
    setQaError(null);
    if (!promptText) setQuestion('');

    const userMsg: QaMessage = {
      id: createId('qa-u'),
      role: 'user',
      text: q,
      createdAt: new Date().toISOString(),
    };

    const withUser: VaultDocument = {
      ...activeDoc,
      qaHistory: [...activeDoc.qaHistory, userMsg],
    };
    onUpdateDoc(withUser);

    try {
      const blob = await getBlob(activeDoc.blobId);
      if (!blob) throw new Error('FILE_NOT_FOUND_LOCALLY');

      const answer = await askDocumentQuestion(
        blob,
        activeDoc.fileName,
        activeDoc.mimeType,
        q,
        activeDoc.qaHistory,
        language
      );

      const botMsg: QaMessage = {
        id: createId('qa-a'),
        role: 'assistant',
        text: answer,
        createdAt: new Date().toISOString(),
      };

      onUpdateDoc({
        ...withUser,
        qaHistory: [...withUser.qaHistory, botMsg],
      });

      window.setTimeout(() => {
        qaEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } catch (err) {
      if (err instanceof DocumentApiError) {
        setQaError(isEn ? err.message : err.messageMy);
      } else if (err instanceof Error && err.message === 'FILE_NOT_FOUND_LOCALLY') {
        setQaError(
          isEn
            ? 'Original file is stored only on the phone where it was uploaded.'
            : 'မူရင်းဖိုင်သည် တင်ထားခဲ့သော ဖုန်းထဲတွင်သာ ရှိပါသည်။'
        );
      } else {
        setQaError(
          isEn ? 'Could not answer right now.' : 'မေးခွန်းဖြေကြားရာတွင် အမှားဖြစ်ပွားပါသည်။'
        );
      }
    } finally {
      setAskingId(null);
    }
  };

  const handleSaveDraftToNrc = async (doc: VaultDocument) => {
    const d = doc.analysis?.nrcDraft;
    if (!d) return;
    let frontBlobId: string | undefined;
    if (doc.mimeType.startsWith('image/') || doc.mimeType === 'application/pdf') {
      const blob = await getBlob(doc.blobId);
      if (blob) {
        frontBlobId = createId('nrc-front');
        await saveBlob(frontBlobId, blob);
      }
    }
    const cardType: NrcCardType =
      d.cardType === 'associate'
        ? 'associate'
        : d.cardType === 'naturalized'
        ? 'naturalized'
        : 'citizen';

    onImportNrc({
      id: createId('nrc'),
      isSample: false,
      label: (d.fullName || 'အသစ်').slice(0, 80),
      fullName: (d.fullName || doc.title).slice(0, 160),
      nrcNumber: (d.nrcNumber || '—').slice(0, 80),
      cardType,
      fatherName: (d.fatherName || '').slice(0, 160),
      dateOfBirth: (d.dateOfBirth || '').slice(0, 40),
      race: (d.race || '').slice(0, 80),
      religion: (d.religion || '').slice(0, 80),
      bloodType: (d.bloodType || '').slice(0, 20),
      height: (d.height || '').slice(0, 40),
      occupation: (d.occupation || '').slice(0, 120),
      distinguishingMarks: (d.distinguishingMarks || '').slice(0, 200),
      address: (d.address || '').slice(0, 400),
      issueDate: (d.issueDate || '').slice(0, 40),
      frontImageBlobId: frontBlobId,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveDraftToHousehold = async (doc: VaultDocument) => {
    const d = doc.analysis?.householdDraft;
    if (!d) return;
    const blob = await getBlob(doc.blobId);
    let frontBlobId: string | undefined;
    if (blob) {
      frontBlobId = createId('hh-front');
      await saveBlob(frontBlobId, blob);
    }

    const members: HouseholdMember[] = (d.members ?? [])
      .filter((m) => m && m.fullName?.trim())
      .map((m) => ({
        id: createId('m'),
        fullName: (m.fullName || '').trim().slice(0, 160),
        relationship: (m.relationship || 'မိသားစုဝင်').trim().slice(0, 80),
        gender: m.gender === 'မ' || m.gender?.toLowerCase() === 'female' ? 'မ' : 'ကျား',
        dateOfBirth: (m.dateOfBirth || '').trim().slice(0, 40),
        fatherName: (m.fatherName || '').trim().slice(0, 160),
        motherName: (m.motherName || '').trim().slice(0, 160),
        raceReligion: (m.raceReligion || '').trim().slice(0, 100),
        nrcNumber: (m.nrcNumber || '').trim().slice(0, 80),
        occupation: (m.occupation || '').trim().slice(0, 120),
        notes: (m.notes || '').trim().slice(0, 200),
      }));

    onImportHousehold({
      id: createId('hh'),
      isSample: false,
      title: (doc.analysis?.title || doc.title).slice(0, 160),
      serialNumber: (d.serialNumber || 'ပုံစံ ၆၆/၆').slice(0, 120),
      householdCode: (d.householdCode || '').slice(0, 80),
      issuingOffice: (d.issuingOffice || '').slice(0, 240),
      region: (d.region || '').slice(0, 100),
      township: (d.township || '').slice(0, 100),
      wardOrVillage: (d.wardOrVillage || '').slice(0, 120),
      streetAddress: (d.streetAddress || '').slice(0, 160),
      houseNumber: (d.houseNumber || '').slice(0, 80),
      issueDate: (d.issueDate || '').slice(0, 40),
      members,
      frontPageBlobId: frontBlobId,
      frontPageName: doc.fileName.slice(0, 180),
      frontPageMime: doc.mimeType.slice(0, 120),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopy = (val: string, key: string, label?: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    onToast(
      label
        ? `${label} ${isEn ? 'copied' : 'ကူးယူပြီးပါပြီ'}`
        : isEn
        ? 'Copied'
        : 'ကူးယူပြီးပါပြီ'
    );
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDelete = async (doc: VaultDocument) => {
    await deleteBlob(doc.blobId).catch(() => {});
    onDeleteDoc(doc.id);
    setConfirmDeleteId(null);
    setSelectedId(null);
    onToast(isEn ? 'File deleted' : 'ဖိုင်ကို ဖျက်ပြီးပါပြီ');
  };

  const defaultQuestions = isEn
    ? [
        'Summarize key dates and IDs in this file.',
        'List all names and addresses found.',
      ]
    : [
        'အရေးကြီးရက်စွဲနဲ့ နံပါတ်တွေ ထုတ်ပြပေးပါ',
        'ပါဝင်တဲ့ အမည်နဲ့ လိပ်စာအတိအကျ ပြောပြပါ',
      ];

  // Detail view (phone drill-down)
  if (activeDoc) {
    const hasNrcDraft = Boolean(
      activeDoc.analysis?.nrcDraft &&
        (activeDoc.analysis.nrcDraft.fullName || activeDoc.analysis.nrcDraft.nrcNumber)
    );
    const hasHouseholdDraft = Boolean(
      activeDoc.analysis?.householdDraft &&
        ((activeDoc.analysis.householdDraft.members?.length ?? 0) > 0 ||
          activeDoc.analysis.householdDraft.serialNumber ||
          activeDoc.analysis.householdDraft.township)
    );

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setAnalysisError(null);
            setQaError(null);
          }}
          className="min-h-[38px] px-2 -ml-2 rounded-lg text-xs font-medium text-[#0F5C4D] dark:text-[#5EC4AD] inline-flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEn ? 'Back to Files' : 'ဖိုင်စာရင်းသို့ ပြန်သွားရန်'}</span>
        </button>

        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] overflow-hidden">
          <div className="p-4 border-b border-black/8 dark:border-white/10 space-y-3">
            <div className="space-y-1">
              <p className="text-[11px] text-[#52605D] dark:text-[#9AA8A4]">
                <span className="font-mono font-semibold text-[#121C1A] dark:text-[#F1F5F3]">
                  {getFileKindLabel(activeDoc.mimeType, activeDoc.fileName)}
                </span>
                {' · '}
                <span className="font-mono tabular-nums">
                  {formatBytes(activeDoc.sizeBytes)}
                </span>
                {' · '}
                {formatShortDate(activeDoc.uploadedAt, language)}
              </p>
              <h2 className="text-base font-extrabold text-[#121C1A] dark:text-white break-words text-3d">
                {activeDoc.title}
              </h2>
              <p className="text-[11px] text-[#73827F] truncate">{activeDoc.fileName}</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={analyzingId === activeDoc.id || !hasLocalBlob}
                onClick={() => runAnalysisForDoc(activeDoc)}
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {analyzingId === activeDoc.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : activeDoc.analysis ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <ScanText className="w-3.5 h-3.5" />
                )}
                <span>
                  {analyzingId === activeDoc.id
                    ? isEn
                      ? 'Analyzing...'
                      : 'ဖတ်ရှုနေသည်...'
                    : activeDoc.analysis
                    ? isEn
                      ? 'Re-analyze'
                      : 'ပြန်ဖတ်'
                    : isEn
                    ? 'Analyze AI'
                    : 'AI ခွဲခြမ်း'}
                </span>
              </button>

              {hasLocalBlob && (
                <button
                  type="button"
                  onClick={() =>
                    onQuickShow({
                      type: 'blob',
                      title: activeDoc.title,
                      subtitle: activeDoc.fileName,
                      blobId: activeDoc.blobId,
                      mimeType: activeDoc.mimeType,
                    })
                  }
                  className="min-h-[40px] px-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-xs font-medium text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Open' : 'ဖွင့်'}</span>
                </button>
              )}

              {previewUrl && (
                <a
                  href={previewUrl}
                  download={activeDoc.fileName}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-[#52605D] dark:text-[#9AA8A4] inline-flex items-center justify-center"
                  aria-label="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
              )}

              {confirmDeleteId === activeDoc.id ? (
                <button
                  type="button"
                  onClick={() => handleDelete(activeDoc)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
                >
                  {isEn ? 'Confirm' : 'ဖျက်မည်'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeDoc.id)}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE3E0] dark:border-[#243530] text-[#73827F] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {previewUrl && activeDoc.mimeType.startsWith('image/') && (
              <button
                type="button"
                onClick={() =>
                  onQuickShow({
                    type: 'blob',
                    title: activeDoc.title,
                    subtitle: activeDoc.fileName,
                    blobId: activeDoc.blobId,
                    mimeType: activeDoc.mimeType,
                  })
                }
                className="block w-full rounded-xl overflow-hidden border border-[#DCE3E0] dark:border-[#243530] bg-[#F6F8F7] dark:bg-[#0D1412] cursor-pointer"
              >
                <img
                  src={previewUrl}
                  alt={activeDoc.title}
                  className="w-full h-44 object-contain"
                />
              </button>
            )}

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#52605D] dark:text-[#9AA8A4]">
                {isEn ? 'Category:' : 'အမျိုးအစား -'}
              </span>
              <select
                value={activeDoc.category}
                onChange={(e) =>
                  onUpdateDoc({
                    ...activeDoc,
                    category: e.target.value as DocumentCategory,
                  })
                }
                className="h-8 px-2 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-[#F6F8F7] dark:bg-[#0D1412] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
              >
                {CATEGORIES.filter((c): c is DocumentCategory => c !== 'all').map((c) => (
                  <option key={c} value={c}>
                    {getCategoryLabel(c, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 space-y-5">
            {analysisError && (
              <p className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-3.5 py-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </p>
            )}

            {analyzingId === activeDoc.id ? (
              <div className="space-y-3 py-2" aria-busy="true">
                <div className="flex items-center gap-2 text-xs font-medium text-[#0F5C4D] dark:text-[#5EC4AD]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {isEn ? 'Reading file with AI...' : 'AI ဖြင့် ဖိုင်ကို ဖတ်ရှုနေပါသည်...'}
                  </span>
                </div>
                <div className="space-y-2 animate-pulse">
                  <div className="h-3.5 bg-[#EEF2F0] dark:bg-[#1E2E2A] rounded w-3/4" />
                  <div className="h-3.5 bg-[#EEF2F0] dark:bg-[#1E2E2A] rounded w-full" />
                  <div className="h-3.5 bg-[#EEF2F0] dark:bg-[#1E2E2A] rounded w-5/6" />
                </div>
              </div>
            ) : activeDoc.analysis ? (
              <>
                {hasNrcDraft && (
                  <div className="p-3.5 rounded-xl bg-[#FDF1F3] dark:bg-[#2B171D] border border-[#D9A7B2] dark:border-[#6B3342] space-y-2">
                    <p className="text-xs font-semibold text-[#6B1F32] dark:text-[#F5B4C3]">
                      {isEn ? 'NRC card detected' : 'မှတ်ပုံတင်အချက်အလက် တွေ့ရှိပါသည်'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSaveDraftToNrc(activeDoc)}
                      className="w-full min-h-[38px] rounded-lg bg-[#6B1F32] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{isEn ? 'Save to NRC Cards' : 'မှတ်ပုံတင်အိတ်ထဲ သိမ်းမည်'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {hasHouseholdDraft && (
                  <div className="p-3.5 rounded-xl bg-[#E6F1EE] dark:bg-[#16332B] border border-[#0F5C4D]/25 space-y-2">
                    <p className="text-xs font-semibold text-[#0F5C4D] dark:text-[#8EE0CB]">
                      {isEn
                        ? `Form 66/6 detected (${activeDoc.analysis.householdDraft?.members?.length ?? 0} members)`
                        : `အိမ်ထောင်စုဇယား တွေ့ရှိ (${activeDoc.analysis.householdDraft?.members?.length ?? 0} ဦး)`}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSaveDraftToHousehold(activeDoc)}
                      className="w-full min-h-[38px] rounded-lg bg-[#0F5C4D] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>
                        {isEn ? 'Save to Household List' : 'အိမ်ထောင်စုဇယားထဲ သိမ်းမည်'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                    {isEn ? 'Summary' : 'အကျဉ်းချုပ်'}
                  </h3>
                  <p className="text-xs text-[#2A3734] dark:text-[#CED7D4] leading-relaxed">
                    {activeDoc.analysis.summary}
                  </p>
                </section>

                {activeDoc.analysis.keyPoints.length > 0 && (
                  <section className="pt-4 border-t border-[#EEF2F0] dark:border-[#1E2E2A] space-y-2">
                    <h3 className="text-xs font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                      {isEn ? 'Key Points' : 'အဓိကအချက်များ'}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#2A3734] dark:text-[#CED7D4]">
                      {activeDoc.analysis.keyPoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <span className="font-mono tabular-nums text-[11px] text-[#0F5C4D] dark:text-[#5EC4AD] font-semibold mt-0.5 shrink-0">
                            {String(i + 1).padStart(2, '0')}.
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {activeDoc.analysis.warnings.length > 0 && (
                  <section className="p-3 rounded-xl bg-[#FEF9EC] dark:bg-amber-950/35 border border-[#E7C97B] dark:border-amber-800/60 space-y-1">
                    <p className="text-[11px] font-semibold text-[#8A5A00] dark:text-amber-300 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Cautions' : 'သတိပြုရန်'}</span>
                    </p>
                    {activeDoc.analysis.warnings.map((w, i) => (
                      <p key={i} className="text-[11px] text-[#6B4600] dark:text-amber-200/90">
                        — {w}
                      </p>
                    ))}
                  </section>
                )}

                {activeDoc.analysis.extractedFields.length > 0 && (
                  <section className="pt-4 border-t border-[#EEF2F0] dark:border-[#1E2E2A] space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                        {isEn ? 'Extracted Fields' : 'ထုတ်ယူရရှိသော အချက်များ'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          const text = activeDoc.analysis!.extractedFields
                            .map((f) => `${f.label}: ${f.value}`)
                            .join('\n');
                          handleCopy(text, 'all');
                        }}
                        className="text-[11px] text-[#0F5C4D] dark:text-[#5EC4AD] underline cursor-pointer"
                      >
                        {copiedKey === 'all'
                          ? isEn
                            ? 'Copied'
                            : 'ကူးပြီး'
                          : isEn
                          ? 'Copy all'
                          : 'အားလုံးကူး'}
                      </button>
                    </div>
                    <div className="border border-[#DCE3E0] dark:border-[#243530] rounded-xl divide-y divide-[#EEF2F0] dark:divide-[#1E2E2A] overflow-hidden">
                      {activeDoc.analysis.extractedFields.map((field, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="text-[10px] text-[#73827F]">{field.label}</p>
                            <p className="font-medium text-[#121C1A] dark:text-[#ECF1EF] break-words">
                              {field.value}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(field.value, `f-${idx}`, field.label)}
                            className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#EEF2F0] dark:hover:bg-[#1E2E2A] text-[#73827F] flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Copy"
                          >
                            {copiedKey === `f-${idx}` ? (
                              <Check className="w-3.5 h-3.5 text-[#0F5C4D] dark:text-[#5EC4AD]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <p className="text-xs text-[#52605D] dark:text-[#9AA8A4]">
                {isEn
                  ? 'Tap "Analyze AI" above to extract key points and structured fields.'
                  : 'အပေါ်ပါ "AI ခွဲခြမ်း" ခလုတ်ကို နှိပ်၍ အနှစ်ချုပ်ထုတ်နိုင်ပါသည်။'}
              </p>
            )}

            {/* Grounded Q&A */}
            {hasLocalBlob && (
              <section className="pt-4 border-t border-[#DCE3E0] dark:border-[#243530] space-y-3">
                <h3 className="text-xs font-bold text-[#121C1A] dark:text-[#F1F5F3]">
                  {isEn ? 'Ask About This File' : 'ဤဖိုင်အကြောင်း မေးမြန်းရန်'}
                </h3>

                <div className="flex flex-wrap gap-1.5">
                  {(activeDoc.analysis?.suggestedQuestions?.length
                    ? activeDoc.analysis.suggestedQuestions
                    : defaultQuestions
                  ).map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={askingId === activeDoc.id}
                      onClick={() => handleAsk(q)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-[#DCE3E0] dark:border-[#243530] bg-[#F6F8F7] dark:bg-[#0D1412] text-[#121C1A] dark:text-[#ECF1EF] cursor-pointer disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {activeDoc.qaHistory.length > 0 && (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {activeDoc.qaHistory.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl px-3 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                          msg.role === 'user'
                            ? 'bg-[#0F5C4D] text-white ml-6'
                            : 'bg-[#F6F8F7] dark:bg-[#0D1412] border border-[#DCE3E0] dark:border-[#243530] text-[#121C1A] dark:text-[#ECF1EF] mr-4'
                        }`}
                      >
                        {msg.text}
                      </div>
                    ))}
                    <div ref={qaEndRef} />
                  </div>
                )}

                {qaError && (
                  <p className="text-xs text-[#DC2626] dark:text-red-300">{qaError}</p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAsk();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    disabled={askingId === activeDoc.id}
                    placeholder={
                      isEn ? 'Ask a question...' : 'မေးခွန်း ရိုက်ထည့်ပါ...'
                    }
                    className="flex-1 h-11 px-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#0D1412] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
                  />
                  <button
                    type="submit"
                    disabled={!question.trim() || askingId === activeDoc.id}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0F5C4D] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Send question"
                  >
                    {askingId === activeDoc.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </section>
            )}
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Master file list view
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold text-[#121C1A] dark:text-white text-3d-hero">
            {tr(language, {
              my: 'ဖိုင်များနှင့် AI ခွဲခြမ်းမှု',
              en: 'Files & AI Analysis',
              blk: 'ဖိုင်ဖုံႏတွမ်ႏ AI ဖတ်ထွားမုꩻ',
              shn: 'ၾၢႆႇ လႄႈ လွင်ႈထတ်းသၢင် AI',
            })}
          </h1>
          <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
            PDF · DOCX · XLSX · PPTX · Photo
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#52605D] dark:text-[#9FB0AB] cursor-pointer pt-1 shrink-0">
          <input
            type="checkbox"
            checked={autoAnalyze}
            onChange={(e) => setAutoAnalyze(e.target.checked)}
            className="w-4 h-4 accent-[#0F5C4D]"
          />
          <span>
            {tr(language, {
              my: 'AI ဖတ်မည်',
              en: 'Auto AI',
              blk: 'AI ဖတ်',
              shn: 'AI ဢၢၼ်ႇ',
            })}
          </span>
        </label>
      </div>

      {/* Upload card */}
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <div className="led-box-vivid rounded-2xl">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full p-4 rounded-[13.5px] bg-white/95 dark:bg-[#101E1A]/95 hover:bg-[#F2FAF7] dark:hover:bg-[#142822] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'ဖိုင် သို့မဟုတ် ဓာတ်ပုံတင်ရန်',
                  en: 'Upload Document / Photo',
                  blk: 'ဒင်ႏဖိုင် မွေးတဝ်းတဲ့ ပုံႏ',
                  shn: 'တၢင်ႇၾၢႆႇ ဢမ်ႇၼၼ် ၶႅပ်းႁၢင်ႈ',
                })}
              </p>
              <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB] truncate">
                PDF, Word, Excel, PowerPoint, JPG, PNG (≤ 40 MB)
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#73827F] shrink-0" />
        </button>
      </div>

      {uploadError && (
        <p className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-3.5 py-2.5">
          {uploadError}
        </p>
      )}

      {docs.length > 0 && (
        <>
          <div className="relative">
            <Search className="w-4 h-4 text-[#73827F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isEn ? 'Search files...' : 'ဖိုင်အမည် ရှာရန်...'}
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-[#DCE3E0] dark:border-[#243530] bg-white dark:bg-[#141F1C] text-xs text-[#121C1A] dark:text-[#ECF1EF]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EEF2F0] dark:bg-[#141F1C] overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-[#1E2E2A] text-[#121C1A] dark:text-white border border-[#DCE3E0] dark:border-[#2E443E]'
                    : 'text-[#52605D] dark:text-[#9AA8A4]'
                }`}
              >
                {cat === 'all'
                  ? isEn
                    ? `All (${docs.length})`
                    : `အားလုံး (${docs.length})`
                  : getCategoryLabel(cat, language)}
              </button>
            ))}
          </div>
        </>
      )}

      {docs.length === 0 ? (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-6 space-y-3">
            <p className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'စာရွက်တိုင်းကို သိမ်းပြီး AI ဖြင့် ဖတ်ရှုပါ',
                en: 'Store & understand every paper',
                blk: 'သိမ်ꩻလိတ်လာႏကားကအဝ်ႏ ဖတ်ထွားတွမ်ႏ AI',
                shn: 'သိမ်းၽိုၼ်လိၵ်ႈတင်းမူတ်းသေ ဢၢၼ်ႇတင်း AI',
              })}
            </p>
            <ul className="space-y-2 text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
              <li>01. {tr(language, { my: 'PDF၊ Word စာချုပ်နှင့် Slide များကို အနှစ်ချုပ်ထုတ်ပေးသည်။', en: 'Summarize PDFs, Word contracts, and slide decks.', blk: 'ထုတ်အဲဉ်ႏဖေႏ PDF, Word တွမ်ႏ Slide ဖုံႏ။', shn: 'ႁုပ်ႈၼႄပၼ် PDF, Word လႄႈ Slide ၶႃႈ။' })}</li>
              <li>02. {tr(language, { my: 'မှတ်ပုံတင်၊ အိမ်ထောင်စုဇယားနှင့် Excel စာရင်းများ ခွဲထုတ်ပေးသည်။', en: 'Extract NRC numbers, Form 66/6 rows, and Excel tables.', blk: 'ထုတ်ဖေႏ မတ်ပုံတင်၊ လမ်းသားစာႏရင်ꩻတွမ်ႏ Excel စာႏရင်ꩻ။', shn: 'ထုတ်ႇဢဝ်ပၼ် မၢႆၾၢင်၊ သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း လႄႈ Excel ၶႃႈ။' })}</li>
              <li>03. {tr(language, { my: 'ဖိုင်အကြောင်း မြန်မာ/EN/ပအိုဝ်း/ရှမ်း ၄ ဘာသာဖြင့် မေးနိုင်သည်။', en: 'Ask follow-up questions in Burmese, English, Pa’O, or Shan.', blk: 'ရီနွောင်ꩻ မန်း/EN/ပအိုဝ်း/ဖြဝ်ꩻ ၄ ဘာႏသာႏသွူ။', shn: 'ထၢမ်လႆႈ 4 ၽႃႇသႃႇ (မၢၼ်ႈ/EN/ပဢူဝ်း/တႆး) ၶႃႈ။' })}</li>
            </ul>
          </div>
        </div>
      ) : filteredDocs.length === 0 ? (
        <p className="text-center text-xs text-[#52605D] dark:text-[#9AA8A4] py-6">
          {tr(language, {
            my: 'ကိုက်ညီသော ဖိုင် မတွေ့ပါ။',
            en: 'No matching files.',
            blk: 'မော့ꩻတဝ်းဖိုင်။',
            shn: 'ဢမ်ႇႁၼ်ၾၢႆႇၶႃႈ။',
          })}
        </p>
      ) : (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] divide-y divide-black/8 dark:divide-white/10 overflow-hidden">
            {filteredDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedId(doc.id)}
                className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-black/4 dark:hover:bg-white/6 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F6F8F7] dark:bg-[#0B1613] border border-black/10 dark:border-white/12 flex items-center justify-center shrink-0">
                  <FileTypeIcon mimeType={doc.mimeType} fileName={doc.fileName} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#121C1A] dark:text-white truncate text-3d">
                    {doc.title}
                  </p>
                  <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB] truncate">
                    <span className="font-mono">
                      {getFileKindLabel(doc.mimeType, doc.fileName)}
                    </span>
                    {' · '}
                    <span className="font-mono tabular-nums">{formatBytes(doc.sizeBytes)}</span>
                    {' · '}
                    {getCategoryLabel(doc.category, language)}
                    {doc.analysis
                      ? tr(language, {
                          my: ' · ခွဲခြမ်းပြီး',
                          en: ' · AI ready',
                          blk: ' · AI ထွူ',
                          shn: ' · AI ယဝ်ႉ',
                        })
                      : ''}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#73827F] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
