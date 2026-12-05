import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Printer,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Language, QuickShowPayload } from '../types/vault';
import { getBlob } from '../lib/vaultStorage';
import { NrcVisualCard } from './NrcVisualCard';
import { COPY } from '../lib/i18n';

interface QuickShowModalProps {
  payload: QuickShowPayload | null;
  language: Language;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function QuickShowModal({
  payload,
  language,
  onClose,
  onToast,
}: QuickShowModalProps) {
  const isEn = language === 'en';
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [activeTab, setActiveTab] = useState<'digital' | 'front' | 'back'>('digital');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blobMime, setBlobMime] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setZoom(1);
    setRotation(0);
    if (!payload) return;
    setActiveTab(payload.type === 'blob' ? 'front' : 'digital');
  }, [payload]);

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  useEffect(() => {
    let revokedUrl: string | null = null;
    let cancelled = false;

    async function load() {
      if (!payload) {
        setBlobUrl(null);
        return;
      }

      let targetBlobId: string | undefined;
      let targetMime = '';

      if (payload.type === 'blob') {
        targetBlobId = payload.blobId;
        targetMime = payload.mimeType || '';
      } else if (payload.type === 'nrc' && payload.nrc) {
        if (activeTab === 'front') targetBlobId = payload.nrc.frontImageBlobId;
        if (activeTab === 'back') targetBlobId = payload.nrc.backImageBlobId;
      } else if (payload.type === 'household' && payload.household) {
        if (activeTab === 'front') {
          targetBlobId = payload.household.frontPageBlobId;
          targetMime = payload.household.frontPageMime || '';
        }
        if (activeTab === 'back') {
          targetBlobId = payload.household.backPageBlobId;
          targetMime = payload.household.backPageMime || '';
        }
      }

      if (!targetBlobId) {
        setBlobUrl(null);
        setBlobMime('');
        return;
      }

      try {
        const blob = await getBlob(targetBlobId);
        if (cancelled) return;
        if (blob) {
          const url = URL.createObjectURL(blob);
          revokedUrl = url;
          setBlobUrl(url);
          setBlobMime(targetMime || blob.type || '');
        } else {
          setBlobUrl(null);
          setBlobMime('');
        }
      } catch {
        if (!cancelled) {
          setBlobUrl(null);
          setBlobMime('');
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [payload, activeTab]);

  if (!payload) return null;

  const isPdf = blobMime === 'application/pdf';
  const isImage = blobMime.startsWith('image/');

  const hasFrontScan =
    (payload.type === 'nrc' && Boolean(payload.nrc?.frontImageBlobId)) ||
    (payload.type === 'household' && Boolean(payload.household?.frontPageBlobId));
  const hasBackScan =
    (payload.type === 'nrc' && Boolean(payload.nrc?.backImageBlobId)) ||
    (payload.type === 'household' && Boolean(payload.household?.backPageBlobId));

  const handleCopyText = (value: string, label?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    onToast(
      label
        ? `${label} ${isEn ? 'copied' : 'ကူးယူပြီးပါပြီ'}`
        : COPY.copySuccess[language]
    );
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#080C0B]/95 backdrop-blur-sm flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={payload.title}
    >
      {/* Top bar */}
      <div className="no-print flex items-center justify-between gap-2 px-4 h-14 bg-[#121C1A] border-b border-white/10 text-white shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold truncate">{payload.title}</h2>
          {payload.subtitle && (
            <p className="text-[11px] text-white/65 truncate">{payload.subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {payload.copyText && (
            <button
              type="button"
              onClick={() => handleCopyText(payload.copyText!, payload.copyLabel)}
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center justify-center gap-1 cursor-pointer"
              aria-label={payload.copyLabel || 'Copy'}
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
          {payload.type === 'household' && activeTab === 'digital' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] min-w-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              aria-label="Print"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}
          {blobUrl && (
            <a
              href={blobUrl}
              download={payload.title}
              className="min-h-[38px] min-w-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              aria-label="Download"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label={isEn ? 'Close' : 'ပိတ်ရန်'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mode toggle if scans exist */}
      {payload.type !== 'blob' && (hasFrontScan || hasBackScan) && (
        <div className="no-print flex items-center justify-center px-4 py-2 bg-[#121C1A]/90 border-b border-white/10 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/10">
            <button
              type="button"
              onClick={() => {
                setActiveTab('digital');
                setZoom(1);
                setRotation(0);
              }}
              className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                activeTab === 'digital'
                  ? 'bg-white text-[#121C1A]'
                  : 'text-white/80'
              }`}
            >
              {isEn ? 'Digital' : 'ဒစ်ဂျစ်တယ်'}
            </button>
            {hasFrontScan && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('front');
                  setZoom(1);
                  setRotation(0);
                }}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  activeTab === 'front'
                    ? 'bg-white text-[#121C1A]'
                    : 'text-white/80'
                }`}
              >
                {isEn ? 'Front Scan' : 'မူရင်း အရှေ့'}
              </button>
            )}
            {hasBackScan && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('back');
                  setZoom(1);
                  setRotation(0);
                }}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  activeTab === 'back'
                    ? 'bg-white text-[#121C1A]'
                    : 'text-white/80'
                }`}
              >
                {isEn ? 'Back Scan' : 'မူရင်း အနောက်'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Viewport */}
      <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
        {payload.type === 'nrc' && payload.nrc && activeTab === 'digital' && (
          <div className="w-full max-w-[400px] bg-white dark:bg-[#141F1C] rounded-2xl p-4">
            <NrcVisualCard
              record={payload.nrc}
              language={language}
              masked={false}
              onCopy={(_, label) =>
                onToast(`${label} ${isEn ? 'copied' : 'ကူးယူပြီးပါပြီ'}`)
              }
            />
          </div>
        )}

        {payload.type === 'household' && payload.household && activeTab === 'digital' && (
          <div className="w-full max-w-4xl bg-white text-[#121C1A] rounded-2xl p-5 overflow-x-auto my-auto">
            <div className="border-b border-[#DCE3E0] pb-3 mb-4 space-y-1">
              <p className="text-[11px] text-[#52605D]">
                ပြည်ထောင်စုသမ္မတမြန်မာနိုင်ငံတော် · ပုံစံ ၆၆/၆
              </p>
              <h3 className="text-base font-bold">
                အိမ်ထောင်စုလူဦးရေစာရင်း — {payload.household.title}
              </h3>
              <p className="text-xs text-[#52605D]">
                {[
                  payload.household.houseNumber,
                  payload.household.streetAddress,
                  payload.household.wardOrVillage,
                  payload.household.township,
                  payload.household.region,
                ]
                  .filter(Boolean)
                  .join('၊ ')}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#73827F]">
                {[
                  payload.household.serialNumber,
                  payload.household.householdCode ? `UID: ${payload.household.householdCode}` : '',
                  payload.household.issueDate ? `ထုတ်ပေးရက်: ${payload.household.issueDate}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>

            <table className="w-full border-collapse text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-[#121C1A]/20 text-[#52605D]">
                  <th className="py-2 pr-2 font-medium">စဉ်</th>
                  <th className="py-2 px-2 font-medium">အမည်</th>
                  <th className="py-2 px-2 font-medium">တော်စပ်ပုံ</th>
                  <th className="py-2 px-2 font-medium">ကျား/မ</th>
                  <th className="py-2 px-2 font-medium">မွေးသက္ကရာဇ်</th>
                  <th className="py-2 px-2 font-medium">အဘ/အမိ</th>
                  <th className="py-2 px-2 font-medium">မှတ်ပုံတင်</th>
                  <th className="py-2 pl-2 font-medium">အလုပ်အကိုင်</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3E0]">
                {payload.household.members.map((m, idx) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-2 font-mono tabular-nums text-[#52605D]">{idx + 1}</td>
                    <td className="py-2.5 px-2 font-semibold">{m.fullName}</td>
                    <td className="py-2.5 px-2">{m.relationship}</td>
                    <td className="py-2.5 px-2">{m.gender}</td>
                    <td className="py-2.5 px-2 font-mono tabular-nums">{m.dateOfBirth}</td>
                    <td className="py-2.5 px-2 text-[#52605D]">
                      {[m.fatherName, m.motherName].filter(Boolean).join(' / ') || '—'}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums">{m.nrcNumber || '—'}</td>
                    <td className="py-2.5 pl-2">{m.occupation || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="mt-4 pt-3 border-t border-[#DCE3E0] text-[10px] text-[#73827F]">
              {COPY.disclaimer[language]}
            </p>
          </div>
        )}

        {(payload.type === 'blob' || activeTab === 'front' || activeTab === 'back') && (
          <div className="w-full h-full flex items-center justify-center">
            {blobUrl && isImage && (
              <div className="overflow-auto max-w-full max-h-full flex items-center justify-center p-2">
                <img
                  src={blobUrl}
                  alt={payload.title}
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="max-h-[75vh] max-w-full object-contain rounded-lg bg-white"
                />
              </div>
            )}

            {blobUrl && isPdf && (
              <iframe
                src={blobUrl}
                title={payload.title}
                className="w-full max-w-3xl h-[78vh] rounded-xl bg-white border border-white/15"
              />
            )}

            {blobUrl && !isImage && !isPdf && (
              <div className="bg-white dark:bg-[#141F1C] text-[#121C1A] dark:text-[#ECF1EF] rounded-2xl p-6 max-w-sm text-center space-y-3">
                <p className="text-sm font-semibold break-words">{payload.title}</p>
                <p className="text-xs text-[#52605D] dark:text-[#9AA8A4]">
                  {isEn
                    ? 'Download Office files to open them, or ask questions in the AI analysis tab.'
                    : 'Word, Excel, PowerPoint ဖိုင်များကို ဒေါင်းလုဒ်ဆွဲကြည့်နိုင်ပြီး AI မေးမြန်းမှုဖြင့် တိုက်ရိုက်ဖတ်ရှုနိုင်ပါသည်။'}
                </p>
                <a
                  href={blobUrl}
                  download={payload.title}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F5C4D] text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download File' : 'ဒေါင်းလုဒ်ဆွဲရန်'}</span>
                </a>
              </div>
            )}

            {!blobUrl && (
              <p className="text-xs text-white/75 text-center px-6">
                {isEn
                  ? 'Original scan file is stored only on the phone where it was uploaded.'
                  : 'မူရင်းစကန်ဖိုင်သည် တင်ထားခဲ့သော ဖုန်းထဲတွင်သာ ရှိပါသည်။'}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom zoom/rotate controls */}
      {blobUrl && isImage && (
        <div className="no-print flex items-center justify-center gap-2 px-4 py-3 bg-[#121C1A] border-t border-white/10 text-white shrink-0 pb-safe">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="min-h-[40px] px-3 rounded-lg bg-white/10 flex items-center gap-1.5 text-xs font-medium cursor-pointer ml-2"
          >
            <RotateCw className="w-4 h-4" />
            <span>{isEn ? 'Rotate' : 'လှည့်'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
