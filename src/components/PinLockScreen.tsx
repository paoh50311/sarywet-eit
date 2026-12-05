import { useState } from 'react';
import { Lock } from 'lucide-react';
import type { BgPreset, Language } from '../types/vault';
import { hashPin } from '../lib/vaultStorage';
import { COPY, tr } from '../lib/i18n';
import { getBgPresetConfig } from '../lib/themePresets';

interface PinLockScreenProps {
  expectedHash: string;
  language: Language;
  bgPreset?: BgPreset;
  onUnlock: () => void;
  onSignOut?: () => void;
}

export function PinLockScreen({
  expectedHash,
  language,
  bgPreset = 'jade',
  onUnlock,
  onSignOut,
}: PinLockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const bg = getBgPresetConfig(bgPreset);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = await hashPin(pin.trim());
    if (h === expectedHash) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div
      className={`min-h-dvh ${bg.outerLight} ${bg.outerDark} flex items-center justify-center p-4`}
    >
      <div className="led-box-vivid rounded-[28px] w-full max-w-[380px]">
        <form
          onSubmit={handleSubmit}
          className={`w-full ${bg.cardLight} ${bg.cardDark} rounded-[25.5px] p-7 space-y-5 text-center`}
        >
          <div className="led-ring w-14 h-14 mx-auto">
            <div className="w-full h-full rounded-full bg-[#0F5C4D] text-white flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#121C1A] dark:text-[#F1F5F3] text-3d-hero">
              {COPY.brand[language]}
            </h1>
            <p className="text-xs text-[#52605D] dark:text-[#9AA8A4] mt-1">
              {tr(language, {
                my: 'သိမ်းဆည်းထားသော စာရွက်စာတမ်းများကို ကြည့်ရှုရန် PIN ထည့်ပါ။',
                en: 'Enter your PIN to view saved documents.',
                blk: 'ထွားလိတ်လာႏကသိမ်ꩻခါꩻတာႏ သော့ꩻဖေႏ PIN သွော့။',
                shn: 'သႂ်ႇမၢႆ PIN တႃႇတူၺ်းၽိုၼ်လိၵ်ႈဢၼ်သိမ်းဝႆႉၶႃႈ။',
              })}
            </p>
          </div>

          <div className="led-box-slim rounded-xl">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setError(false);
                setPin(e.target.value.replace(/\D/g, ''));
              }}
              placeholder="••••"
              className="w-full h-12 px-4 rounded-[10.5px] bg-[#F6F8F7] dark:bg-[#0D1412] text-[#121C1A] dark:text-[#F1F5F3] text-center text-lg font-mono tracking-[0.4em]"
            />
          </div>

          {error && (
            <p className="text-xs text-[#DC2626] dark:text-red-300">
              {tr(language, {
                my: 'PIN မှားယွင်းနေပါသည်။ ထပ်မံရိုက်ထည့်ပါ။',
                en: 'Incorrect PIN. Please try again.',
                blk: 'PIN မာႏနေသွူ။ တဲမ်းသော့ꩻယင်းသွော့။',
                shn: 'မၢႆ PIN ၽိတ်းယူႇၶႃႈ။ သႂ်ႇထႅင်ႈၶႃႈ။',
              })}
            </p>
          )}

          <button
            type="submit"
            disabled={pin.length < 4}
            className="btn-3d w-full min-h-[48px] rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] disabled:opacity-50 text-white text-sm font-bold text-3d-white cursor-pointer"
          >
            {tr(language, {
              my: 'ဖွင့်မည်',
              en: 'Unlock',
              blk: 'ဗွောင်မယ်',
              shn: 'ပိုတ်ႇ',
            })}
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs text-[#73827F] hover:text-[#121C1A] dark:hover:text-white underline underline-offset-2 cursor-pointer"
            >
              {tr(language, {
                my: 'အခြား Google အကောင့်ဖြင့် ဝင်မည်',
                en: 'Switch Google Account',
                blk: 'ပြောင်ꩻနွို့ Google အကောင့်အလင်',
                shn: 'လႅၵ်ႈၶဝ်ႈ Google ဢၵွင်ႉတၢင်ႇဢၼ်',
              })}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
