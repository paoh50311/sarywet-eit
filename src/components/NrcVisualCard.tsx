import { useState } from 'react';
import { Check, Copy, Maximize2, RotateCw, User } from 'lucide-react';
import type { Language, NrcRecord } from '../types/vault';
import { maskSensitiveNumber } from '../data/nrcCatalog';
import { tr } from '../lib/i18n';

interface NrcVisualCardProps {
  record: NrcRecord;
  language: Language;
  masked: boolean;
  onCopy?: (value: string, label: string) => void;
  onQuickShow?: () => void;
  onEdit?: () => void;
  hasScannedPhotos?: boolean;
}

export function NrcVisualCard({
  record,
  language,
  masked,
  onCopy,
  onQuickShow,
  onEdit,
  hasScannedPhotos = false,
}: NrcVisualCardProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const patternClass =
    record.cardType === 'associate'
      ? 'nrc-card-pattern-green'
      : record.cardType === 'naturalized'
      ? 'nrc-card-pattern-blue'
      : 'nrc-card-pattern';

  const inkClass =
    record.cardType === 'associate'
      ? 'text-[#144B3C] dark:text-[#9FE3CC]'
      : record.cardType === 'naturalized'
      ? 'text-[#1E3B6B] dark:text-[#B3CEFB]'
      : 'text-[#6B1F32] dark:text-[#F5B4C3]';

  const ruleClass =
    record.cardType === 'associate'
      ? 'border-[#B8D2C8] dark:border-[#234C3F]'
      : record.cardType === 'naturalized'
      ? 'border-[#B9C8DF] dark:border-[#283F63]'
      : 'border-[#E6BDC6] dark:border-[#522733]';

  const titleMy =
    record.cardType === 'associate'
      ? 'ဧည့်နိုင်ငံသားလက်မှတ်'
      : record.cardType === 'naturalized'
      ? 'နိုင်ငံသားပြုခွင့်ရလက်မှတ်'
      : 'နိုင်ငံသားစိစစ်ရေးကတ်ပြား';

  const handleCopy = (val: string, key: string, label: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    onCopy?.(val, label);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const displayNrc = maskSensitiveNumber(record.nrcNumber, masked);
  const displayNrcEn = record.nrcNumberEn ? maskSensitiveNumber(record.nrcNumberEn, masked) : '';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="led-box rounded-2xl">
        <div
          className={`relative w-full rounded-[14px] ${patternClass} transition-colors duration-200 overflow-hidden`}
        >
          {/* Top official header strip */}
          <div className={`px-4 pt-3.5 pb-2.5 border-b ${ruleClass} flex items-start justify-between gap-2`}>
            <div className="min-w-0">
              <p className={`text-[10px] font-medium leading-snug ${inkClass} opacity-85`}>
                ပြည်ထောင်စုသမ္မတမြန်မာနိုင်ငံတော်
              </p>
              <h3 className={`text-[14px] font-extrabold tracking-tight mt-0.5 ${inkClass} text-3d`}>
                {titleMy}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <p className={`text-[10px] font-semibold ${inkClass} opacity-85`}>
                {side === 'front'
                  ? tr(language, { my: 'အရှေ့ဘက်', en: 'Front', blk: 'ဖဲ့ꩻငါ', shn: 'ၽၢႆႇၼႃႈ' })
                  : tr(language, { my: 'အနောက်ဘက်', en: 'Back', blk: 'ဖဲ့ꩻချာ', shn: 'ၽၢႆႇလင်' })}
              </p>
              {record.serialNo && (
                <p className={`text-[10px] font-mono tabular-nums ${inkClass} opacity-85`}>
                  {masked ? '••••••' : record.serialNo}
                </p>
              )}
            </div>
          </div>

          {/* Card body */}
          {side === 'front' ? (
            <div className="p-4 space-y-3">
              {/* Portrait + Name row */}
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-16 h-21 rounded-xl overflow-hidden border ${ruleClass} bg-white/80 dark:bg-black/25 flex items-center justify-center shrink-0`}
                >
                  {record.portraitUrl && !imgError ? (
                    <img
                      src={record.portraitUrl}
                      alt={record.fullName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className={`w-7 h-7 ${inkClass} opacity-50`} strokeWidth={1.6} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className={`text-[11px] font-medium ${inkClass} opacity-85 truncate`}>
                    {record.label}
                  </p>
                  <p className="text-[16.5px] font-extrabold text-[#121C1A] dark:text-[#F6F8F7] leading-snug break-words text-3d">
                    {record.fullName}
                  </p>
                  {record.fullNameEn && (
                    <p className="text-xs text-[#52605D] dark:text-[#B9C4C0] truncate">
                      {record.fullNameEn}
                    </p>
                  )}
                </div>
              </div>

              {/* Highlighted NRC Number row */}
              <div
                className={`py-2.5 border-t border-b ${ruleClass} flex items-center justify-between gap-2`}
              >
                <div className="min-w-0">
                  <p className={`text-[10px] ${inkClass} opacity-80`}>
                    {tr(language, {
                      my: 'မှတ်ပုံတင်အမှတ်',
                      en: 'NRC Number',
                      blk: 'မတ်ပုံတင်ဂဏန်ꩻ',
                      shn: 'မၢႆၾၢင်',
                    })}
                  </p>
                  <p
                    className={`text-[15.5px] font-extrabold font-mono tabular-nums tracking-tight ${inkClass} break-all text-3d`}
                  >
                    {displayNrc}
                  </p>
                  {displayNrcEn && (
                    <p className="text-[11px] font-mono tabular-nums text-[#52605D] dark:text-[#B9C4C0] break-all">
                      {displayNrcEn}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      record.nrcNumber,
                      'nrc',
                      tr(language, {
                        my: 'မှတ်ပုံတင်အမှတ်',
                        en: 'NRC number',
                        blk: 'မတ်ပုံတင်ဂဏန်ꩻ',
                        shn: 'မၢႆၾၢင်',
                      })
                    )
                  }
                  className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg bg-white/85 dark:bg-black/30 hover:bg-white dark:hover:bg-black/45 border border-black/10 dark:border-white/15 text-[#121C1A] dark:text-[#F6F8F7] flex items-center justify-center gap-1 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                  aria-label="Copy NRC number"
                >
                  {copiedKey === 'nrc' ? (
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === 'nrc'
                      ? tr(language, { my: 'ကူးပြီး', en: 'Done', blk: 'ကူꩻထွူ', shn: 'ယဝ်ႉ' })
                      : tr(language, { my: 'ကူး', en: 'Copy', blk: 'ကူꩻ', shn: 'ထုတ်ႇ' })}
                  </span>
                </button>
              </div>

              {/* Compact 2-column fields */}
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'အဘအမည်',
                      en: "Father's Name",
                      blk: 'ဖါမဉ်ꩻ',
                      shn: 'ၸိုဝ်ႈဢူႈ',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] truncate">
                    {record.fatherName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'မွေးသက္ကရာဇ်',
                      en: 'Date of Birth',
                      blk: 'လွူးနီꩻ',
                      shn: 'ဝၼ်းၵိူတ်ႇ',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] font-mono tabular-nums">
                    {masked ? '••-••-••••' : record.dateOfBirth || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'လူမျိုး / ဘာသာ',
                      en: 'Race / Religion',
                      blk: 'လိုꩻမျိုꩻ / ဘာႏသာႏ',
                      shn: 'ၸၢဝ်းၶိူဝ်း / ၽႃႇသႃႇ',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] truncate">
                    {[record.race, record.religion].filter(Boolean).join(' / ') || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'ထုတ်ပေးရက်စွဲ',
                      en: 'Issue Date',
                      blk: 'ထုတ်ဖေႏမွူးနီꩻ',
                      shn: 'ဝၼ်းဢွၵ်ႇပၼ်',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] font-mono tabular-nums">
                    {record.issueDate || '—'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                <div className="col-span-2">
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'အလုပ်အကိုင်',
                      en: 'Occupation',
                      blk: 'ထာꩻမာꩻ',
                      shn: 'ၼႃႈၵၢၼ်',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3]">
                    {record.occupation || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, { my: 'အရပ်', en: 'Height', blk: 'အထို', shn: 'တၢင်းသုင်' })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3]">
                    {record.height || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'သွေးအုပ်စု',
                      en: 'Blood Type',
                      blk: 'သွီႏအုပ်စု',
                      shn: 'ၸုမ်းလိူတ်ႈ',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] font-mono">
                    {record.bloodType || '—'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                    {tr(language, {
                      my: 'ထင်ရှားသည့်အမှတ်အသား',
                      en: 'Distinguishing Marks',
                      blk: 'အမတ်အသားထင်ႏသျှာꩻ',
                      shn: 'တီႈမၢႆၸႅင်ႈလႅင်း',
                    })}
                  </dt>
                  <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3]">
                    {record.distinguishingMarks || 'မရှိ'}
                  </dd>
                </div>
                <div
                  className={`col-span-2 pt-2 border-t ${ruleClass} flex items-start justify-between gap-2`}
                >
                  <div className="min-w-0">
                    <dt className="text-[10px] text-[#52605D] dark:text-[#B9C4C0]">
                      {tr(language, {
                        my: 'နေရပ်လိပ်စာ',
                        en: 'Address',
                        blk: 'အုံခင်ႏလမ်း',
                        shn: 'တီႈယူႇ',
                      })}
                    </dt>
                    <dd className="font-semibold text-[#121C1A] dark:text-[#F1F5F3] leading-relaxed">
                      {masked
                        ? tr(language, {
                            my: 'လိပ်စာကို ယာယီဖုံးကွယ်ထားပါသည်',
                            en: 'Address masked',
                            blk: 'အွဉ်ႏဗဉ်ႏခါꩻ လိပ်စာသွူ',
                            shn: 'သိူင်ႇဝႆႉတီႈယူႇၶႃႈ',
                          })
                        : record.address || '—'}
                    </dd>
                  </div>
                  {record.address && !masked && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          record.address,
                          'addr',
                          tr(language, {
                            my: 'နေရပ်လိပ်စာ',
                            en: 'Address',
                            blk: 'လိပ်စာ',
                            shn: 'တီႈယူႇ',
                          })
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-white/80 dark:bg-black/30 border border-black/10 dark:border-white/15 text-[11px] font-semibold text-[#121C1A] dark:text-[#F1F5F3] flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'addr' ? (
                        <Check className="w-3 h-3 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>
                        {copiedKey === 'addr'
                          ? '✓'
                          : tr(language, { my: 'ကူး', en: 'Copy', blk: 'ကူꩻ', shn: 'ထုတ်ႇ' })}
                      </span>
                    </button>
                  )}
                </div>
              </dl>
            </div>
          )}

          {/* Quiet bottom metadata strip */}
          <div
            className={`px-4 py-2 border-t ${ruleClass} bg-white/45 dark:bg-black/20 flex items-center justify-between gap-2 text-[11px] text-[#52605D] dark:text-[#B9C4C0]`}
          >
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {record.isSample && (
                <span>
                  {tr(language, { my: 'နမူနာ', en: 'Sample', blk: 'နမူႏနာႏ', shn: 'ပိူင်ယၢင်ႇ' })}
                </span>
              )}
              {record.isSample && hasScannedPhotos && <span aria-hidden="true">·</span>}
              {hasScannedPhotos && (
                <span className="text-[#0F5C4D] dark:text-[#6EE7B7] font-medium">
                  {tr(language, {
                    my: 'မူရင်းပုံတွဲပြီး',
                    en: 'Photo attached',
                    blk: 'တွဲꩻခါꩻပုံႏထွူ',
                    shn: 'ၵပ်းၶႅပ်းႁၢင်ႈယဝ်ႉ',
                  })}
                </span>
              )}
              {!record.isSample && !hasScannedPhotos && (
                <span className="truncate">
                  {tr(language, {
                    my: 'Cloud သိမ်းပြီး',
                    en: 'Cloud synced',
                    blk: 'သိမ်ꩻခါꩻ Cloud ထွူ',
                    shn: 'သိမ်းၼိူဝ် Cloud ယဝ်ႉ',
                  })}
                </span>
              )}
            </div>
            {record.nrcNumberEn && (
              <button
                type="button"
                onClick={() => handleCopy(record.nrcNumberEn!, 'nrcEn', 'EN NRC')}
                className="text-[11px] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'nrcEn' ? 'EN ✓' : 'Copy EN'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Touch-friendly single row actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSide((prev) => (prev === 'front' ? 'back' : 'front'))}
          className="flex-1 min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-white/90 dark:bg-[#101E1A]/90 text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span>
            {side === 'front'
              ? tr(language, { my: 'နောက်ဘက်', en: 'Back', blk: 'ဖဲ့ꩻချာ', shn: 'ၽၢႆႇလင်' })
              : tr(language, { my: 'ရှေ့ဘက်', en: 'Front', blk: 'ဖဲ့ꩻငါ', shn: 'ၽၢႆႇၼႃႈ' })}
          </span>
        </button>

        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="min-h-[42px] px-3.5 rounded-xl border border-black/12 dark:border-white/15 bg-white/90 dark:bg-[#101E1A]/90 text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB] whitespace-nowrap cursor-pointer"
          >
            {tr(language, { my: 'ပြင်', en: 'Edit', blk: 'ဖျင်', shn: 'မႄး' })}
          </button>
        )}

        {onQuickShow && (
          <button
            type="button"
            onClick={onQuickShow}
            className="btn-3d flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-xs font-bold text-white flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer text-3d-white"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>
              {tr(language, { my: 'အမြန်ပြ', en: 'Quick Show', blk: 'အွဉ်ႏနယ်မွိုင်', shn: 'ၼႄဝႆး' })}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
