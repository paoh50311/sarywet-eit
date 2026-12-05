import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import type { Language } from '../types/vault';
import { tr } from '../lib/i18n';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'menu' | 'card' | 'link';
  onInstalled?: () => void;
  onAction?: () => void;
}

export function PWAInstallButton({
  language,
  variant = 'card',
  onInstalled,
  onAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    onAction?.();
    if (isInstallable) {
      const ok = await install();
      if (ok) onInstalled?.();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? tr(language, {
        my: 'ဖုန်းထဲ App ထည့်သွင်းရန်',
        en: 'Install App on Phone',
        blk: 'သော့ꩻ App ဖုန်းကို',
        shn: 'သႂ်ႇ App ၼႂ်းၾူၼ်း',
      })
    : isIOS
    ? tr(language, {
        my: 'iPhone တွင် ထည့်သွင်းနည်း',
        en: 'Install on iPhone',
        blk: 'သော့ꩻ iPhone ကိုနယ်ꩻ',
        shn: 'လၢႆးသႂ်ႇၼိူဝ် iPhone',
      })
    : tr(language, {
        my: 'ဖုန်း Home Screen တင်ရန်',
        en: 'Add to Home Screen',
        blk: 'ဒင်ႏဖုန်း Home Screen',
        shn: 'သႂ်ႇၼိူဝ် Home Screen',
      });

  return (
    <>
      {variant === 'menu' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center justify-between gap-2 text-xs font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </span>
          {isInstallable && (
            <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" aria-hidden="true" />
          )}
        </button>
      )}

      {variant === 'card' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="btn-3d w-full min-h-[42px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer text-3d-white"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {variant === 'link' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A] dark:text-[#4ADE80] hover:underline cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>
            {tr(language, {
              my: 'Install App',
              en: 'Install App',
              blk: 'Install App',
              shn: 'Install App',
            })}
          </span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install App Guide"
        >
          <div
            className="w-full max-w-[360px] led-box-vivid rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-[13.5px] bg-white dark:bg-[#0D1A16] p-4 space-y-3 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
                  <Smartphone className="w-4 h-4 text-[#22C55E]" />
                  <span>
                    {isIOS
                      ? tr(language, {
                          my: 'iPhone / iPad တွင် ထည့်သွင်းနည်း',
                          en: 'Install on iPhone / iPad',
                          blk: 'သော့ꩻ iPhone / iPad ကိုနယ်ꩻ',
                          shn: 'လၢႆးသႂ်ႇၼိူဝ် iPhone / iPad',
                        })
                      : tr(language, {
                          my: 'Android ဖုန်းတွင် App လို ထည့်သုံးနည်း',
                          en: 'Install on Android Phone',
                          blk: 'သော့ꩻ Android ဖုန်းကိုနယ်ꩻ',
                          shn: 'လၢႆးသႂ်ႇၼိူဝ် Android',
                        })}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="w-7 h-7 rounded-full bg-black/8 dark:bg-white/10 flex items-center justify-center text-[#121C1A] dark:text-white cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {isIOS ? (
                <ol className="text-xs text-[#2B3936] dark:text-[#D5E1DD] space-y-2 list-decimal pl-4 leading-relaxed">
                  <li>
                    {tr(language, {
                      my: 'Safari ဘရောက်ဇာအောက်ခြေရှိ Share ခလုတ်ကို နှိပ်ပါ။',
                      en: 'Tap the Share button in the Safari toolbar.',
                      blk: 'နျꩻ Share ခလုတ် Safari အလာကိုသွော့။',
                      shn: 'တဵၵ်းပုမ်ႇ Share ၼႂ်း Safari ၶႃႈ။',
                    })}
                  </li>
                  <li>
                    {tr(language, {
                      my: 'Add to Home Screen ကို ရွေးပြီး Add နှိပ်ပါ။',
                      en: 'Scroll down, tap Add to Home Screen, then tap Add.',
                      blk: 'လွိုက် Add to Home Screen ထွူ နျꩻ Add သွော့။',
                      shn: 'လိူၵ်ႈ Add to Home Screen သေ တဵၵ်း Add ၶႃႈ။',
                    })}
                  </li>
                </ol>
              ) : (
                <ol className="text-xs text-[#2B3936] dark:text-[#D5E1DD] space-y-2 list-decimal pl-4 leading-relaxed">
                  <li>
                    {tr(language, {
                      my: 'Chrome ဘရောက်ဇာဖြင့် App လင့်ခ်ကို ဖွင့်ပါ။',
                      en: 'Open the shared app link in Google Chrome.',
                      blk: 'ဗွောင် App လင့်ခ်တွမ်ႏ Google Chrome သွော့။',
                      shn: 'ပိုတ်ႇလိင်ႉ App ၼႂ်း Google Chrome ၶႃႈ။',
                    })}
                  </li>
                  <li>
                    {tr(language, {
                      my: 'ညာဘက်အပေါ်ထောင့် အစက် ၃ စက် (⋮) → Install app / Add to Home screen ကို နှိပ်ပါ။',
                      en: 'Tap the menu (⋮) → Install app or Add to Home screen.',
                      blk: 'နျꩻ (⋮) → Install app ဟဲ့ꩻ Add to Home screen သွော့။',
                      shn: 'တဵၵ်း (⋮) → Install app ဢမ်ႇၼၼ် Add to Home screen ၶႃႈ။',
                    })}
                  </li>
                  <li>
                    {tr(language, {
                      my: 'Google Login နဲ့ AI စကန်ဖတ်စနစ် အပြည့်အစုံ ဖုန်း App အတိုင်း အလုပ်လုပ်ပါမည်။',
                      en: 'Runs full-screen like a native app with Google Login & offline cache.',
                      blk: 'သုံꩻလꩻနုဲင်း App အစဲစ် တွမ်ႏ Google Login တွမ်ႏ အော့ဖ်လိုင်းသွူ။',
                      shn: 'ၸႂ်ႉလႆႈမိူၼ် App ဢၼ်တႄႉ ဢိၵ်ႇတင်း Google Login ၶႃႈ။',
                    })}
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[38px] rounded-xl bg-[#0F5C4D] text-white text-xs font-bold cursor-pointer"
              >
                {tr(language, { my: 'နားလည်ပါပြီ', en: 'Got it', blk: 'သေနာႏလဲဉ်း', shn: 'ပွင်ႇၸႂ်ယဝ်ႉ' })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineBanner({ language }: { language: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print mx-4 mt-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-[11px] font-semibold flex items-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {tr(language, {
          my: 'အော့ဖ်လိုင်း — ဖုန်းထဲသိမ်းထားသော ဒေတာကို ပြသနေပါသည်။',
          en: 'Offline mode — showing saved device records.',
          blk: 'အော့ဖ်လိုင်း — အွဉ်ႏနယ်ဖေႏဒေတာ သိမ်ꩻခါꩻဖုန်းကိုသွူ။',
          shn: 'ဢွပ်ႉလၢႆး — ၼႄဝႆႉၶေႃႈမုၼ်း ဢၼ်သိမ်းၼႂ်းၾူၼ်းၶႃႈ။',
        })}
      </span>
    </div>
  );
}
