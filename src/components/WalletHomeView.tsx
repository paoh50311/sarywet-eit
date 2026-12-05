import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileSearch,
  Maximize2,
  Plus,
  StickyNote,
  Upload,
} from 'lucide-react';
import type {
  HouseholdRecord,
  Language,
  NavTab,
  NrcRecord,
  PrivateNote,
  QuickShowPayload,
  VaultDocument,
} from '../types/vault';
import { maskSensitiveNumber } from '../data/nrcCatalog';
import { NrcVisualCard } from './NrcVisualCard';
import { COPY, tr } from '../lib/i18n';
import { SUPPORTED_FILE_ACCEPT } from '../lib/apiClient';

interface WalletHomeViewProps {
  userDisplayName: string;
  nrcs: NrcRecord[];
  households: HouseholdRecord[];
  notes: PrivateNote[];
  docs: VaultDocument[];
  language: Language;
  masked: boolean;
  onToggleMask: () => void;
  onLoadSamples: () => void;
  onClearSamples: () => void;
  onNavigate: (tab: NavTab) => void;
  onQuickUploadFile: (file: File) => void;
  onQuickShow: (payload: QuickShowPayload) => void;
  onToast: (message: string) => void;
}

export function WalletHomeView({
  userDisplayName,
  nrcs,
  households,
  notes,
  docs,
  language,
  masked,
  onToggleMask,
  onLoadSamples,
  onClearSamples,
  onNavigate,
  onQuickUploadFile,
  onQuickShow,
  onToast,
}: WalletHomeViewProps) {
  const [copiedAddr, setCopiedAddr] = useState(false);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  const primaryNrc = nrcs.find((n) => n.isPrimary) ?? nrcs[0] ?? null;
  const primaryHousehold = households[0] ?? null;
  const pinnedNotes = notes.filter((n) => n.pinned).slice(0, 2);
  const previewNotes = pinnedNotes.length > 0 ? pinnedNotes : notes.slice(0, 2);
  const totalMembers = households.reduce((sum, h) => sum + h.members.length, 0);
  const isEmptyVault =
    nrcs.length === 0 && households.length === 0 && notes.length === 0 && docs.length === 0;
  const hasSamples =
    nrcs.some((n) => n.isSample) || households.some((h) => h.isSample);

  const primaryAddress = primaryHousehold
    ? [
        primaryHousehold.houseNumber,
        primaryHousehold.streetAddress,
        primaryHousehold.wardOrVillage,
        primaryHousehold.township,
        primaryHousehold.region,
      ]
        .filter(Boolean)
        .join('၊ ')
    : '';

  const copyAddress = () => {
    if (!primaryAddress) return;
    navigator.clipboard?.writeText(primaryAddress).catch(() => {});
    setCopiedAddr(true);
    onToast(
      tr(language, {
        my: 'နေရပ်လိပ်စာ ကူးယူပြီးပါပြီ',
        en: 'Address copied',
        blk: 'ကူꩻထွူလဲဉ်း အုံခင်ႏလမ်းလိပ်စာ',
        shn: 'ထုတ်ႇဢဝ်တီႈယူႇယဝ်ႉၶႃႈ',
      })
    );
    window.setTimeout(() => setCopiedAddr(false), 1600);
  };

  return (
    <div className="space-y-5">
      {/* Greeting + Privacy mask button */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#0F5C4D] dark:text-[#6EE7B7] font-semibold truncate text-3d">
            {tr(language, {
              my: `မင်္ဂလာပါ၊ ${userDisplayName}`,
              en: `Hello, ${userDisplayName}`,
              blk: `မင်္ဂလာႏဒျာႏ၊ ${userDisplayName}`,
              shn: `မႂ်ႇသုင်ၶႃႈ၊ ${userDisplayName}`,
            })}
          </p>
          <h1 className="text-[19px] font-extrabold tracking-tight text-[#121C1A] dark:text-white leading-snug mt-0.5 text-3d-hero">
            {tr(language, {
              my: 'လုံခြုံသော ကိုယ်ပိုင်စာရွက်အိတ်',
              en: 'Your Protected Pocket Vault',
              blk: 'လုံႏခြုံႏဒါႏ နမ်းပဲင်ႏလိတ်လာႏထုံ',
              shn: 'ထူင်သိမ်းၽိုၼ်လိၵ်ႈ ဢၼ်ႁူမ်ႇလူမ်ႈ',
            })}
          </h1>
        </div>

        <div className="led-box-slim rounded-xl shrink-0">
          <button
            type="button"
            onClick={onToggleMask}
            className="min-h-[38px] px-3 rounded-[10.5px] bg-white/95 dark:bg-[#111E1B]/95 text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {masked ? (
              <Eye className="w-4 h-4 text-[#22C55E]" />
            ) : (
              <EyeOff className="w-4 h-4 text-[#3B82F6]" />
            )}
            <span>
              {masked
                ? tr(language, { my: 'ပြရန်', en: 'Show', blk: 'အွဉ်ႏနယ်', shn: 'ၼႄ' })
                : tr(language, { my: 'ဖုံးရန်', en: 'Hide', blk: 'အွဉ်ႏဗဉ်ႏ', shn: 'သိူင်ႇ' })}
            </span>
          </button>
        </div>
      </div>

      {/* Empty first-time Google user prompt (explicit sample seed button) */}
      {isEmptyVault && (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'သင့် Google အကောင့် အိတ်အသစ် အဆင်သင့်ဖြစ်ပါပြီ',
                en: 'Your Google cloud vault is ready',
                blk: 'နာꩻ Google အကောင့် ထုံတသာ အဆင်ႏပြေႏလဲဉ်းသွူ',
                shn: 'ထူင် Google ဢၵွင်ႉမႂ်ႇၸဝ်ႈၵဝ်ႇ ႁၢင်ႈႁႅၼ်းယဝ်ႉၶႃႈ',
              })}
            </h2>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
              {tr(language, {
                my: 'ကိုယ်ပိုင် မှတ်ပုံတင်၊ အိမ်ထောင်စုဇယားနှင့် မှတ်စုများကို စတင်ထည့်သွင်းနိုင်သလို စမ်းသုံးကြည့်ရန် နမူနာဒေတာလည်း တစ်ချက်နှိပ် ထည့်နိုင်ပါသည်။',
                en: 'Start by adding your real NRC card, Form 66/6 household list, or notes — or load editable sample records to try it out first.',
                blk: 'သော့ꩻစနွောင်ꩻလဲဉ်း မတ်ပုံတင်၊ လမ်းသားစာႏရင်ꩻတွမ်ႏ မတ်တောင်ꩻဖုံႏ၊ ယံကစမ်ꩻထွားတာႏ သော့ꩻနမူႏနာႏဒေတာတဲ့ လꩻဒျာႏသွူ။',
                shn: 'တႄႇသႂ်ႇလႆႈ မၢႆၾၢင်၊ သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း လႄႈ လိၵ်ႈမၢႆတွင်း ဢမ်ႇၼၼ် သႂ်ႇၶေႃႈမုၼ်းပိူင်ယၢင်ႇသေ ၸၢမ်းတူၺ်းလႆႈၶႃႈ။',
              })}
            </p>
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => onNavigate('nrc')}
                className="btn-3d flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {tr(language, {
                    my: 'မှတ်ပုံတင်ထည့်',
                    en: 'Add NRC',
                    blk: 'သော့ꩻမတ်ပုံတင်',
                    shn: 'သႂ်ႇမၢႆၾၢင်',
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={onLoadSamples}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#162924] text-[#121C1A] dark:text-[#ECF1EF] text-xs font-semibold cursor-pointer"
              >
                {tr(language, {
                  my: 'နမူနာ ထည့်ကြည့်မည်',
                  en: 'Try Sample Data',
                  blk: 'စမ်ꩻထွားနမူႏနာႏ',
                  shn: 'ၸၢမ်းတူၺ်းပိူင်ယၢင်ႇ',
                })}
              </button>
            </div>
          </div>
        </div>
      )}

      {hasSamples && (
        <div className="led-box-slim rounded-xl">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[10.5px] bg-[#E6F1EE]/95 dark:bg-[#132B24]/95 text-xs">
            <span className="text-[#0F5C4D] dark:text-[#8EE0CB] font-medium">
              {tr(language, {
                my: 'နမူနာဒေတာများ ပါဝင်နေပါသည်',
                en: 'Showing sample starter records',
                blk: 'အဝ်ႏအွဉ်ႏနယ် နမူႏနာႏဒေတာဖုံႏသွူ',
                shn: 'ပႃးဝႆႉၶေႃႈမုၼ်းပိူင်ယၢင်ႇၶႃႈ',
              })}
            </span>
            <button
              type="button"
              onClick={onClearSamples}
              className="font-bold text-[#0F5C4D] dark:text-[#8EE0CB] underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              {tr(language, { my: 'ရှင်းမည်', en: 'Clear', blk: 'ဖျက်သျှင်ꩻ', shn: 'ၽဵဝ်ႈ' })}
            </button>
          </div>
        </div>
      )}

      {/* 2x2 Compact Touch Summary Grid with 4-color LED Borders + 3D Numbers */}
      <div className="grid grid-cols-2 gap-3">
        <div className="led-box rounded-2xl">
          <button
            type="button"
            onClick={() => onNavigate('nrc')}
            className="w-full p-3.5 rounded-[14px] bg-white/95 dark:bg-[#101E1A]/95 text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#52605D] dark:text-[#9FB0AB] text-3d">
                {COPY.navShort.nrc[language]}
              </p>
              <span className="w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_6px_#22C55E]" />
            </div>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80] mt-1 text-3d-num">
              {nrcs.length}
              <span className="text-[11px] font-sans font-medium text-[#73827F] ml-1.5">
                {tr(language, { my: 'ကတ်', en: 'cards', blk: 'ကတ်', shn: 'မႂ်' })}
              </span>
            </p>
          </button>
        </div>

        <div className="led-box rounded-2xl">
          <button
            type="button"
            onClick={() => onNavigate('household')}
            className="w-full p-3.5 rounded-[14px] bg-white/95 dark:bg-[#101E1A]/95 text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#52605D] dark:text-[#9FB0AB] text-3d">
                {COPY.navShort.household[language]}
              </p>
              <span className="w-2 h-2 rounded-full bg-[#FACC15] shadow-[0_0_6px_#FACC15]" />
            </div>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#D97706] dark:text-[#FACC15] mt-1 text-3d-num">
              {totalMembers}
              <span className="text-[11px] font-sans font-medium text-[#73827F] ml-1.5">
                {tr(language, { my: 'ဦး', en: 'people', blk: 'ဖြာꩻ', shn: 'ၵေႃႉ' })}
              </span>
            </p>
          </button>
        </div>

        <div className="led-box rounded-2xl">
          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="w-full p-3.5 rounded-[14px] bg-white/95 dark:bg-[#101E1A]/95 text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#52605D] dark:text-[#9FB0AB] text-3d">
                {COPY.navShort.notes[language]}
              </p>
              <span className="w-2 h-2 rounded-full bg-[#EF4444] shadow-[0_0_6px_#EF4444]" />
            </div>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#DC2626] dark:text-[#F87171] mt-1 text-3d-num">
              {notes.length}
              <span className="text-[11px] font-sans font-medium text-[#73827F] ml-1.5">
                {tr(language, { my: 'ခု', en: 'notes', blk: 'ဗာႏ', shn: 'ဢၼ်' })}
              </span>
            </p>
          </button>
        </div>

        <div className="led-box rounded-2xl">
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="w-full p-3.5 rounded-[14px] bg-white/95 dark:bg-[#101E1A]/95 text-left active:scale-[0.985] transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#52605D] dark:text-[#9FB0AB] text-3d">
                {COPY.navShort.docs[language]}
              </p>
              <span className="w-2 h-2 rounded-full bg-[#3B82F6] shadow-[0_0_6px_#3B82F6]" />
            </div>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA] mt-1 text-3d-num">
              {docs.length}
              <span className="text-[11px] font-sans font-medium text-[#73827F] ml-1.5">
                {tr(language, { my: 'ဖိုင်', en: 'files', blk: 'ဖိုင်', shn: 'ၾၢႆႇ' })}
              </span>
            </p>
          </button>
        </div>
      </div>

      {/* Primary NRC Card */}
      {primaryNrc && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'ပင်မ မှတ်ပုံတင်ကတ်',
                en: 'Primary NRC Card',
                blk: 'အထျꩻ မတ်ပုံတင်ကတ်',
                shn: 'မၢႆၾၢင်ပိူင်လူင်',
              })}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('nrc')}
              className="text-xs font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>
                {tr(language, { my: 'အားလုံး', en: 'All', blk: 'ကားကအဝ်ႏ', shn: 'တင်းမူတ်း' })}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <NrcVisualCard
            record={primaryNrc}
            language={language}
            masked={masked}
            hasScannedPhotos={Boolean(
              primaryNrc.frontImageBlobId || primaryNrc.backImageBlobId
            )}
            onCopy={(_, label) => onToast(`${label} ${COPY.copySuccess[language]}`)}
            onEdit={() => onNavigate('nrc')}
            onQuickShow={() =>
              onQuickShow({
                type: 'nrc',
                title: `${primaryNrc.fullName} — ${COPY.navShort.nrc[language]}`,
                subtitle: primaryNrc.nrcNumber,
                nrc: primaryNrc,
                copyText: primaryNrc.nrcNumber,
                copyLabel: tr(language, {
                  my: 'နံပါတ်ကူး',
                  en: 'Copy NRC',
                  blk: 'ကူꩻဂဏန်ꩻ',
                  shn: 'ထုတ်ႇမၢႆ',
                }),
              })
            }
          />
        </section>
      )}

      {/* Primary Household Summary */}
      {primaryHousehold && (
        <section className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'အိမ်ထောင်စုဇယား (ပုံစံ ၆၆/၆)',
                  en: 'Household List (Form 66/6)',
                  blk: 'လမ်းသားစာႏရင်ꩻ (ပုံႏစံႏ ၆၆/၆)',
                  shn: 'သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း (66/6)',
                })}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('household')}
                className="text-xs font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>
                  {tr(language, { my: 'စီမံရန်', en: 'Open', blk: 'ဗွောင်ထွား', shn: 'ပိုတ်ႇ' })}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-[#121C1A] dark:text-[#ECF1EF] text-3d">
                {primaryHousehold.title}
              </p>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
                {masked
                  ? tr(language, {
                      my: 'နေရပ်လိပ်စာကို ယာယီဖုံးကွယ်ထားပါသည်',
                      en: 'Address masked',
                      blk: 'အွဉ်ႏဗဉ်ႏခါꩻ လိပ်စာသွူ',
                      shn: 'သိူင်ႇဝႆႉတီႈယူႇၶႃႈ',
                    })
                  : primaryAddress || '—'}
              </p>
            </div>

            <div className="divide-y divide-black/8 dark:divide-white/10 border-t border-b border-black/8 dark:border-white/10">
              {primaryHousehold.members.slice(0, 3).map((m, i) => (
                <div
                  key={m.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#121C1A] dark:text-[#ECF1EF] truncate">
                    <span className="font-mono text-[#73827F] mr-1.5">{i + 1}.</span>
                    {m.fullName}
                  </span>
                  <span className="text-[#52605D] dark:text-[#9FB0AB] font-mono tabular-nums shrink-0 text-[11px]">
                    {m.nrcNumber ? maskSensitiveNumber(m.nrcNumber, masked) : m.relationship}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyAddress}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedAddr ? (
                  <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#52605D] dark:text-[#9AA8A4]" />
                )}
                <span>
                  {tr(language, {
                    my: 'လိပ်စာကူး',
                    en: 'Copy Address',
                    blk: 'ကူꩻလိပ်စာ',
                    shn: 'ထုတ်ႇတီႈယူႇ',
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onQuickShow({
                    type: 'household',
                    title: primaryHousehold.title,
                    subtitle: primaryHousehold.serialNumber,
                    household: primaryHousehold,
                    copyText: primaryAddress,
                    copyLabel: tr(language, {
                      my: 'လိပ်စာကူး',
                      en: 'Copy Address',
                      blk: 'ကူꩻလိပ်စာ',
                      shn: 'ထုတ်ႇတီႈယူႇ',
                    }),
                  })
                }
                className="btn-3d flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>
                  {tr(language, {
                    my: 'အမြန်ပြ',
                    en: 'Quick Show',
                    blk: 'အွဉ်ႏနယ်မွိုင်',
                    shn: 'ၼႄဝႆး',
                  })}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Pinned / Recent Notes preview */}
      {previewNotes.length > 0 && (
        <section className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
                <StickyNote className="w-4 h-4 text-[#EF4444]" />
                <span>
                  {tr(language, {
                    my: 'အရေးကြီး မှတ်စုများ',
                    en: 'Pinned Notes',
                    blk: 'မတ်တောင်ꩻအရေꩻတန်',
                    shn: 'လိၵ်ႈမၢႆတွင်းလမ်ႇလွင်ႈ',
                  })}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="text-xs font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>
                  {tr(language, { my: 'အားလုံး', en: 'All', blk: 'ကားကအဝ်ႏ', shn: 'တင်းမူတ်း' })}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-black/8 dark:divide-white/10">
              {previewNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="w-full py-2.5 text-left cursor-pointer"
                >
                  <p className="text-xs font-bold text-[#121C1A] dark:text-[#ECF1EF] truncate text-3d">
                    {n.title}
                  </p>
                  {n.content && (
                    <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] line-clamp-2 mt-0.5">
                      {n.content}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Quick AI Document Upload Strip */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <FileSearch className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'စာရွက် / ဖိုင် AI ဖြင့် ခွဲခြမ်းရန်',
                  en: 'Analyze Docs & Files (AI)',
                  blk: 'ဖတ်ထွားလိတ်လာႏ/ဖိုင် တွမ်ႏ AI',
                  shn: 'ထတ်းသၢင်ၽိုၼ်လိၵ်ႈတင်း AI',
                })}
              </h2>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] mt-0.5">
                PDF · Word (.docx) · Excel (.xlsx) · PowerPoint (.pptx) · Photo
              </p>
            </div>
          </div>
          <input
            ref={uploadRef}
            type="file"
            accept={SUPPORTED_FILE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                onQuickUploadFile(f);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="btn-3d w-full min-h-[44px] px-4 rounded-xl bg-[#0F172A] dark:bg-[#0F5C4D] hover:bg-[#1E293B] dark:hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer text-3d-white"
          >
            <Upload className="w-4 h-4" />
            <span>
              {tr(language, {
                my: 'ဖိုင်တင်၍ AI ဖြင့် ဖတ်ရှုမည်',
                en: 'Upload & Analyze File',
                blk: 'ဒင်ႏဖိုင် ဖတ်ထွားတွမ်ႏ AI',
                shn: 'တၢင်ႇၾၢႆႇသေ ဢၢၼ်ႇတင်း AI',
              })}
            </span>
          </button>
        </div>
      </section>

      <p className="text-[11px] text-[#73827F] dark:text-[#8A9A95] leading-relaxed">
        {COPY.disclaimer[language]}
      </p>
    </div>
  );
}
