import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Info,
  Mail,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Language } from '../types/vault';
import { APP_ICON_URL, COPY, tr } from '../lib/i18n';

export const CONTACT_EMAIL = 'htunofficial9@gmail.com';
export const CONTACT_FACEBOOK_URL = 'https://www.facebook.com/share/1DpDSV6zSV/';

interface AboutContactCardsProps {
  language: Language;
  onToast?: (message: string) => void;
}

export function AboutContactCards({ language, onToast }: AboutContactCardsProps) {
  const [copiedField, setCopiedField] = useState<'email' | 'facebook' | null>(null);

  const handleCopy = async (value: string, field: 'email' | 'facebook') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((cur) => (cur === field ? null : cur)), 1800);
      onToast?.(
        field === 'email'
          ? tr(language, {
              my: 'အီးမေးလ် ကူးယူပြီးပါပြီ။',
              en: 'Email copied.',
              blk: 'ကူးထွူလဲဉ်း အီးမေးလ်သွူ။',
              shn: 'ၵူးဢဝ်ဢီးမေးလ်ယဝ်ႉၶႃႈ။',
            })
          : tr(language, {
              my: 'Facebook လင့်ခ် ကူးယူပြီးပါပြီ။',
              en: 'Facebook link copied.',
              blk: 'ကူးထွူလဲဉ်း Facebook လင့်ခ်သွူ။',
              shn: 'ၵူးဢဝ်လိင်ႉ Facebook ယဝ်ႉၶႃႈ။',
            })
      );
    } catch {
      onToast?.(value);
    }
  };

  return (
    <div className="space-y-3">
      {/* About Us Card */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
              <Info className="w-4 h-4 text-[#22C55E]" />
              <span>
                {tr(language, {
                  my: 'About Us · ကျွန်ုပ်တို့အကြောင်း',
                  en: 'About Us',
                  blk: 'About Us · နီသွဉ်းသီးအကျောင်ꩻ',
                  shn: 'About Us · လွင်ႈႁဝ်းၶႃႈ',
                })}
              </span>
            </h2>
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
            </div>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0F5C4D]/8 dark:bg-[#0F5C4D]/25 border border-[#0F5C4D]/15 dark:border-[#5EC4AD]/20">
            <div className="led-box-slim w-11 h-11 rounded-xl shrink-0">
              <img
                src={APP_ICON_URL}
                alt={COPY.brand[language]}
                className="w-full h-full object-cover rounded-[9.5px]"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#121C1A] dark:text-white truncate text-3d">
                {COPY.brand[language]}
              </p>
              <p className="text-[11px] font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(language, {
                    my: 'ရေးသားဖန်တီးသူ — ခွန်အေးထွန်း',
                    en: 'Creator — Khun Aye Htun (ခွန်အေးထွန်း)',
                    blk: 'တဲမ်းဖန်ဆင်ꩻသား — ခွန်အေးထွန်း',
                    shn: 'ၽူႈတႅမ်ႈသၢင်ႈ — ခွန်အေးထွန်း',
                  })}
                </span>
              </p>
            </div>
          </div>

          <p className="text-xs text-[#2B3936] dark:text-[#D5E1DD] leading-relaxed">
            {tr(language, {
              my: 'သင့်ရဲ့အချက်အလက်ကို သိမ်းဆည်းလို့ရပါပြီခင်ဗျာ။ ယုံကြည်စိတ်ချစွာ ချိတ်ဆက်လိုက်ပါ။ ရေးသားဖန်တီးသူ (ခွန်အေးထွန်း) မှ ကြိုဆိုပါတယ်ဗျာ။',
              en: 'You can now safely store your personal information. Connect with full trust and confidence — welcome from creator Khun Aye Htun (ခွန်အေးထွန်း)!',
              blk: 'သိမ်ꩻခါꩻနွောင်ꩻလဲဉ်း နာꩻအချက်အလက်ဖုံႏသွူ။ ယွုမ်းအံႏသꩻဆွော့ꩻဆွော့ꩻတွမ်ႏ ချိတ်ဆက်သွော့။ တဲမ်းဖန်ဆင်ꩻသား (ခွန်အေးထွန်း) ကျိုႏဆွုမ်ႏဒျာႏသွူ။',
              shn: 'သိမ်းဝႆႉၶေႃႈမုၼ်းၸဝ်ႈၵဝ်ႇလႆႈယဝ်ႉၶႃႈ။ ယုမ်ႇယမ်ၸႂ်မၼ်ႈၵိုမ်းသေ ၵပ်းသိုပ်ႇၶဝ်ႈၸႂ်ႉလႆႈၶႃႈ။ ၽူႈတႅမ်ႈသၢင်ႈ (ခွန်အေးထွန်း) ႁပ်ႉတွၼ်ႈယူႇၶႃႈ။',
            })}
          </p>
        </div>
      </section>

      {/* Contact Us Card */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
            <MessageCircle className="w-4 h-4 text-[#3B82F6]" />
            <span>
              {tr(language, {
                my: 'Contact Us · ဆက်သွယ်ရန်',
                en: 'Contact Us',
                blk: 'Contact Us · ဆွယ်ꩻသွယ်ႏရန်ႏ',
                shn: 'Contact Us · ၵပ်းသိုပ်ႇႁဝ်းၶႃႈ',
              })}
            </span>
          </h2>

          {/* Email Row */}
          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F8F7] dark:bg-[#142520]">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="flex-1 min-w-0 flex items-center gap-2.5 group"
            >
              <span className="w-9 h-9 rounded-lg bg-[#EF4444]/15 text-[#DC2626] dark:text-[#F87171] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10.5px] font-semibold text-[#52605D] dark:text-[#9AA8A4]">
                  {tr(language, {
                    my: 'အီးမေးလ် (Email)',
                    en: 'Email',
                    blk: 'အီးမေးလ် (Email)',
                    shn: 'ဢီးမေးလ် (Email)',
                  })}
                </span>
                <span className="block text-xs font-bold font-mono text-[#121C1A] dark:text-white truncate group-hover:underline">
                  {CONTACT_EMAIL}
                </span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopy(CONTACT_EMAIL, 'email')}
              className="w-9 h-9 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E1B17] text-[#52605D] dark:text-[#B4C3BE] hover:text-[#121C1A] dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Copy email"
            >
              {copiedField === 'email' ? (
                <Check className="w-3.5 h-3.5 text-[#22C55E]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Facebook Row */}
          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F8F7] dark:bg-[#142520]">
            <a
              href={CONTACT_FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-0 flex items-center gap-2.5 group"
            >
              <span className="w-9 h-9 rounded-lg bg-[#1877F2]/15 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10.5px] font-semibold text-[#52605D] dark:text-[#9AA8A4]">
                  Facebook
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-[#1877F2] dark:text-[#60A5FA] group-hover:underline truncate">
                  <span className="truncate">
                    {tr(language, {
                      my: 'ခွန်အေးထွန်း Facebook ဖွင့်ရန်',
                      en: 'Open Facebook Page',
                      blk: 'ဗွောင် ခွန်အေးထွန်း Facebook',
                      shn: 'ပိုတ်ႇ Facebook ခွန်အေးထွန်း',
                    })}
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopy(CONTACT_FACEBOOK_URL, 'facebook')}
              className="w-9 h-9 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E1B17] text-[#52605D] dark:text-[#B4C3BE] hover:text-[#121C1A] dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Copy Facebook link"
            >
              {copiedField === 'facebook' ? (
                <Check className="w-3.5 h-3.5 text-[#22C55E]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

interface AboutContactModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onToast?: (message: string) => void;
}

export function AboutContactModal({
  open,
  language,
  onClose,
  onToast,
}: AboutContactModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="About Us & Contact Us"
    >
      <div
        className="w-full max-w-[396px] max-h-[88dvh] overflow-y-auto led-box-vivid rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-[21.5px] bg-[#F4F7F6] dark:bg-[#0B1613] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-1">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'About Us & Contact Us',
                en: 'About Us & Contact Us',
                blk: 'About Us & Contact Us',
                shn: 'About Us & Contact Us',
              })}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/8 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/20 text-[#121C1A] dark:text-white flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <AboutContactCards language={language} onToast={onToast} />
        </div>
      </div>
    </div>
  );
}
