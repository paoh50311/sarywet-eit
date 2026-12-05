import { useEffect, useState } from 'react';
import {
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import {
  CloudRain,
  Info,
  Loader2,
  MessageCircle,
  Moon,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import type { BgPreset, Language, ThemeMode } from '../types/vault';
import { APP_ICON_URL, COPY, LANGUAGES, tr } from '../lib/i18n';
import { BG_PRESETS, getBgPresetConfig } from '../lib/themePresets';
import { AboutContactModal } from './AboutContactSection';
import { DownloadHubModal, getLiveWebAppUrl, shareSmartIdApp } from './PWAInstallButton';
import { isAndroidWebView, isCapacitorNative } from '../hooks/usePWAInstall';
import { ArrowRight, Download, ExternalLink, Lock, Share2 } from 'lucide-react';

interface CapacitorFirebaseAuthPlugin {
  signInWithGoogle?: () => Promise<{
    credential?: { idToken?: string | null; accessToken?: string | null } | null;
  }>;
}

function getNativeGoogleAuthPlugin(): CapacitorFirebaseAuthPlugin | null {
  if (typeof window === 'undefined' || !isCapacitorNative()) return null;
  const win = window as unknown as {
    Capacitor?: { Plugins?: { FirebaseAuthentication?: CapacitorFirebaseAuthPlugin } };
  };
  const plugin = win.Capacitor?.Plugins?.FirebaseAuthentication;
  return plugin && typeof plugin.signInWithGoogle === 'function' ? plugin : null;
}

interface LoginScreenProps {
  language: Language;
  theme: ThemeMode;
  bgPreset: BgPreset;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeBgPreset: (preset: BgPreset) => void;
  onEnterDeviceMode: () => void;
}

export function LoginScreen({
  language,
  theme,
  bgPreset,
  onToggleTheme,
  onChangeLanguage,
  onChangeBgPreset,
  onEnterDeviceMode,
}: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWebViewBlocked, setIsWebViewBlocked] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  };

  const bg = getBgPresetConfig(bgPreset);

  // Complete any pending mobile redirect sign-in on return
  useEffect(() => {
    void getRedirectResult(auth).catch((err: unknown) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code && code !== 'auth/popup-closed-by-user') {
        setError(
          tr(language, {
            my: 'Google လော့အင် ပြန်လည်ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ထပ်မံနှိပ်ကြည့်ပါ။',
            en: 'Could not complete Google redirect sign-in. Please tap again.',
            blk: 'ချိတ်ဆက်ယင်း Google လော့အင် အောင်ႏမျင်ႏတဝ်း။ နျꩻထဲင်းတလဲင်ႏသွော့။',
            shn: 'ၵပ်းသိုပ်ႇ Google လွၵ်ႉဢိၼ်ႇ ဢမ်ႇဢွင်ႇမၢၼ်ၶႃႈ။ တဵၵ်းထႅင်ႈၵမ်းၼိုင်ႈၶႃႈ။',
          })
        );
      }
    });
  }, [language]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      // 1. Prefer native Android Google Sign-In plugin when bundled in Capacitor APK
      const nativeAuth = getNativeGoogleAuthPlugin();
      if (nativeAuth?.signInWithGoogle) {
        const result = await nativeAuth.signInWithGoogle();
        const idToken = result?.credential?.idToken;
        if (idToken) {
          const credential = GoogleAuthProvider.credential(idToken);
          await signInWithCredential(auth, credential);
          return;
        }
      }

      // 2. Standard web popup flow (fast in Chrome, Safari, desktop & PWA)
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      const rawMessage = err instanceof Error ? err.message : '';

      // Auto-fallback to redirect when popups are blocked/unsupported on mobile browsers
      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        !isAndroidWebView()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          // Fall through to helpful error text below
        }
      }

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          tr(language, {
            my: 'လော့အင်ဝင်သည့် ဝင်းဒိုးကို ပိတ်လိုက်ပါသည်။ ထပ်မံနှိပ်၍ ဝင်နိုင်ပါသည်။',
            en: 'Sign-in popup was closed. Tap the button to try again.',
            blk: 'ပေ့ꩻထိုꩻလဲဉ်း လော့အင်ဝင်းဒိုးသွူ။ နျꩻယင်းတလဲင်ႏ နွို့လꩻဒျာႏသွူ။',
            shn: 'ဢိုတ်းပႅတ်ႈဝိၼ်းတူဝ်းၶဝ်ႈဢၵွင်ႉယဝ်ႉ။ တဵၵ်းထႅင်ႈၵမ်းၼိုင်ႈသေ ၶဝ်ႈလႆႈၶႃႈ။',
          })
        );
      } else if (
        isCapacitorNative() ||
        isAndroidWebView() ||
        rawMessage.toLowerCase().includes('disallowed_useragent')
      ) {
        setIsWebViewBlocked(true);
        setError(
          tr(language, {
            my: 'Android APK WebView ထဲတွင် Google popup ကို Google မှ ကန့်သတ်ထားပါသည်။ အောက်ပါ “ဖုန်းထဲတွင် တိုက်ရိုက်ဝင်သုံးမည်” ခလုတ်ဖြင့် ချက်ချင်း ဝင်သုံးနိုင်ပါသည် (PIN လော့ခ် ခတ်ထားနိုင်သည်)။',
            en: 'Google restricts web popup login inside Android APK WebViews. Tap “Continue on This Phone” below to enter right away with PIN protection, or open in Chrome for Google Cloud sync.',
            blk: 'Android APK WebView ကို Google ပေ့ꩻခါꩻ popup သွူ။ နျꩻ “နွို့သုံꩻတိုက်ရိုက်ဖုန်းကို” လ့ယိုတဲင် သုံꩻလꩻစွဉ်ႏသွူ။',
            shn: 'ၼႂ်း Android APK WebView ၼႆႉ Google ႁႄႉဝႆႉ popup ၶႃႈ။ တဵၵ်း “ၶဝ်ႈၸႂ်ႉၵမ်းသိုဝ်ႈၼႂ်းၾူၼ်း” တႂ်ႈၼႆႉသေ ၸႂ်ႉလႆႈၵမ်းလဵဝ်ၶႃႈ။',
          })
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          tr(language, {
            my: 'ဘရောက်ဇာမှ popup ကို ပိတ်ထားပါသည်။ ခွင့်ပြုပြီး ထပ်မံကြိုးစားပေးပါ။',
            en: 'Popup was blocked by your browser. Please allow popups and try again.',
            blk: 'ဘရောက်ဇာ ပေ့ꩻခါꩻ popup သွူ။ ဖေႏခွင်ꩻထွူမꩻ ကျိုꩻစာꩻယင်းသွော့။',
            shn: 'ပရၢဝ်ႇၸႃႇႁႄႉဝႆႉ popup ၶႃႈ။ ပၼ်ၶႂၢင်ႉသေ ၸၢမ်းထႅင်ႈၶႃႈ။',
          })
        );
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          tr(language, {
            my: 'ဤ Domain ကို Firebase Authorized domains ထဲ မထည့်ရသေးပါ။ Firebase Console → Authentication → Settings တွင် ထည့်ပေးပါ။',
            en: 'This domain is not authorized yet in Firebase Console → Authentication → Settings.',
            blk: 'Domain ယို တသော့ꩻဗာႏဒွိုန်း Firebase Authorized domains ကိုသွူ။',
            shn: 'ပႆႇလႆႈသႂ်ႇ Domain ၼႆႉ ၼႂ်း Firebase Authorized domains ၶႃႈ။',
          })
        );
      } else if (code === 'auth/network-request-failed') {
        setError(
          tr(language, {
            my: 'အင်တာနက်ချိတ်ဆက်မှု မရှိပါ။ စစ်ဆေးပြီး ထပ်မံကြိုးစားပေးပါ။',
            en: 'Network error. Please check your internet connection.',
            blk: 'အင်တာနက်လိုင်း အဲဉ်ထဝ်းသွူ။ စစ်ဆေꩻထွူ ကျိုꩻစာꩻယင်းသွော့။',
            shn: 'ဢမ်ႇမီးသၢႆဢိၼ်ႇထႃႇၼႅတ်ႉၶႃႈ။ ၵူတ်ႇထတ်းသေ ၸၢမ်းထႅင်ႈၶႃႈ။',
          })
        );
      } else {
        setError(
          tr(language, {
            my: 'Google အကောင့်ဖြင့် ဝင်ရောက်မရပါ။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားပေးပါ။',
            en: 'Could not sign in with Google right now. Please try again.',
            blk: 'နွို့တွမ်ႏ Google အကောင့် လꩻတဝ်းဒွိုန်းသွူ။ ပွေါးတဆင်ႏထွူ ကျိုꩻစာꩻယင်းသွော့။',
            shn: 'ပႆႇၶဝ်ႈလႆႈတင်း Google ဢၵွင်ႉၶႃႈ။ ပႂ်ႉၵမ်းၼိုင်ႈသေ ၸၢမ်းထႅင်ႈၶႃႈ။',
          })
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      className={`min-h-dvh w-full flex justify-center ${bg.outerLight} ${bg.outerDark} transition-colors duration-300`}
    >
      <div
        className={`relative w-full max-w-[430px] min-h-dvh sm:min-h-[calc(100dvh-2rem)] sm:my-4 sm:rounded-[30px] ${bg.shellLight} ${bg.shellDark} sm:border sm:border-black/10 dark:sm:border-white/10 flex flex-col justify-between px-5 py-5 pt-safe pb-safe overflow-hidden sm:shadow-xl`}
      >
        {/* Top LED hairline */}
        <div className="led-line-bar absolute top-0 left-0 right-0" />

        {/* Top Utility Bar: 4-Language Selector + Color Picker + Theme Toggle */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div className="led-box-slim rounded-xl flex-1 min-w-0">
              <div className="grid grid-cols-4 gap-0.5 p-1 rounded-[10.5px] bg-white/95 dark:bg-[#0D1714]/95">
                {LANGUAGES.map((item) => {
                  const active = language === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onChangeLanguage(item.code)}
                      className={`min-h-[32px] px-1 rounded-lg text-[10.5px] font-semibold truncate transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0F5C4D] text-white shadow-xs'
                          : 'text-[#52605D] dark:text-[#A3B2AE] hover:text-[#121C1A] dark:hover:text-white'
                      }`}
                    >
                      {item.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowColors((prev) => !prev)}
              className={`min-h-[40px] min-w-[40px] rounded-xl border bg-white/90 dark:bg-[#101C19]/90 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                showColors
                  ? 'border-[#22C55E] text-[#0F5C4D] dark:text-[#4ADE80]'
                  : 'border-black/10 dark:border-white/15 text-[#121C1A] dark:text-[#ECF1EF]'
              }`}
              aria-label={tr(language, {
                my: 'နောက်ခံအရောင် ပြောင်းရန်',
                en: 'Change background color',
                blk: 'ပြောင်ꩻအရောင်ႏခင်ႏလမ်း',
                shn: 'လႅၵ်ႈသီပိုၼ်ႉလင်',
              })}
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/15 bg-white/90 dark:bg-[#101C19]/90 text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={
                theme === 'dark'
                  ? tr(language, { my: 'အလင်းပုံစံ', en: 'Light mode', blk: 'အလေ', shn: 'လႅင်း' })
                  : tr(language, { my: 'အမှောင်ပုံစံ', en: 'Dark mode', blk: 'အခေ့ꩻ', shn: 'လပ်း' })
              }
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <Moon className="w-4 h-4 text-[#1D4ED8]" />
              )}
            </button>
          </div>

          {/* Expandable Background Color Swatch Strip */}
          {showColors && (
            <div className="led-box-slim rounded-2xl">
              <div className="rounded-[14.5px] bg-white/95 dark:bg-[#0E1815]/95 px-3 py-2.5 flex items-center justify-between gap-1.5">
                {BG_PRESETS.map((preset) => {
                  const selected = preset.id === bgPreset;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeBgPreset(preset.id)}
                      title={preset.labels[language]}
                      className={`w-7 h-7 rounded-full shrink-0 transition-transform cursor-pointer ${
                        selected
                          ? 'scale-110 ring-2 ring-offset-2 ring-[#121C1A] dark:ring-white dark:ring-offset-[#0E1815]'
                          : 'hover:scale-105 opacity-85'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatch}, ${preset.swatchDark})`,
                      }}
                      aria-label={preset.labels[language]}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Center Hero + Vivid 4-Color Rotating LED Login Box */}
        <div className="my-auto py-5 space-y-5">
          {/* App Emblem + 3D Title */}
          <div className="text-center space-y-3">
            <div className="relative inline-flex items-center justify-center">
              <div className="led-ambient-halo absolute -inset-2 rounded-3xl pointer-events-none" />
              <div className="led-box-vivid rounded-[22px] w-[76px] h-[76px]">
                <img
                  src={APP_ICON_URL}
                  alt={COPY.brand[language]}
                  className="w-full h-full object-cover rounded-[19.5px]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold tracking-wide text-[#0F5C4D] dark:text-[#6EE7B7] inline-flex items-center gap-1.5 text-3d">
                <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>{COPY.brand[language]}</span>
              </p>
              <h1
                className="text-[24px] font-extrabold tracking-tight text-[#121C1A] dark:text-white leading-snug text-3d-hero px-1"
                style={{ textWrap: 'balance' }}
              >
                {tr(language, {
                  my: 'မိုးရေစိုမှာ မပူရတော့တဲ့ ကိုယ်ပိုင် Smart ID',
                  en: 'Keep your NRC, Household List & Notes safe from rain.',
                  blk: 'ခမ်းထီစိုႏ ခိုးလျားခရာႏလိုႏတဝ်းဒွုမ် နမ်းပဲင်ႏ Smart ID',
                  shn: 'Smart ID သုၼ်ႇတူဝ် ဢမ်ႇလူဝ်ႇမႆႈၸႂ် ၼမ်ႉၽူၼ်ယမ်း',
                })}
              </h1>
            </div>
          </div>

          {/* Showcase Google Login Card with 4-Color Rotating LED Light Perimeter */}
          <div className="relative">
            <div className="led-ambient-halo absolute -inset-1.5 rounded-[28px] opacity-60 pointer-events-none" />
            <div className="led-box-vivid rounded-[26px]">
              <div
                className={`rounded-[23.5px] ${bg.cardLight} ${bg.cardDark} backdrop-blur-md p-5 space-y-4`}
              >
                {/* 4 tiny LED indicator dots representing Green • Yellow • Red • Blue */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#121C1A] dark:text-[#ECF1EF] text-3d">
                    {tr(language, {
                      my: 'Google အကောင့် လုံခြုံရေးစနစ်',
                      en: 'Google Cloud Security',
                      blk: 'Google အကောင့် လုံႏခြုံႏရေꩻ',
                      shn: 'လွင်ႈႁူမ်ႇလူမ်ႈ Google ဢၵွင်ႉ',
                    })}
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_6px_#22C55E]" />
                    <span className="w-2 h-2 rounded-full bg-[#FACC15] shadow-[0_0_6px_#FACC15]" />
                    <span className="w-2 h-2 rounded-full bg-[#EF4444] shadow-[0_0_6px_#EF4444]" />
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6] shadow-[0_0_6px_#3B82F6]" />
                  </div>
                </div>

                <p className="text-xs text-[#52605D] dark:text-[#B4C3BE] leading-relaxed">
                  {tr(language, {
                    my: 'သင့် Google အကောင့်ဖြင့် ဝင်ရောက်သိမ်းဆည်းထားပါက စာရွက်စိုပျက်စီးခြင်း၊ ဖုန်းပြောင်းလဲခြင်း ဖြစ်သည့်တိုင် အချိန်မရွေး ပြန်ထုတ်ကြည့်နိုင်ပါသည်။',
                    en: 'Sign in with your Google account so only you can unlock and restore your records anytime on your phone.',
                    blk: 'နွို့သိမ်ꩻခါꩻတွမ်ႏ နာꩻ Google အကောင့်နဝ်ꩻ လိတ်လာႏစိုႏကုဲင်၊ ပြောင်ꩻဖုန်းတသာတဲ့ ထုတ်ထွားယင်းလꩻသေႏသေႏသွူ။',
                    shn: 'ၶဝ်ႈသိမ်းဝႆႉတင်း Google ဢၵွင်ႉၸဝ်ႈၵဝ်ႇသေ ပိၵ်ႉသမ်ႉၽိုၼ်လိၵ်ႈယမ်း ဢမ်ႇၼၼ် လႅၵ်ႈၾူၼ်းမႂ်ႇၵေႃႈ ပိုတ်ႇတူၺ်းၶိုၼ်းလႆႈတႃႇသေႇၶႃႈ။',
                  })}
                </p>

                {/* Feature highlights with crisp color accents */}
                <div className="space-y-2.5 pt-1 border-t border-black/8 dark:border-white/10">
                  <div className="flex items-center gap-2.5 pt-1.5">
                    <span className="w-7 h-7 rounded-lg bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                      <CloudRain className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-medium text-[#121C1A] dark:text-[#E5ECE9]">
                      {tr(language, {
                        my: 'မှတ်ပုံတင် · အိမ်ထောင်စုဇယား · မှတ်စု · ဖိုင်များ',
                        en: 'NRC · Form 66/6 Household · Notes · Files',
                        blk: 'မတ်ပုံတင် · လမ်းသားစာႏရင်ꩻ · မတ်တောင်ꩻ · ဖိုင်',
                        shn: 'မၢႆၾၢင် · သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း · မၢႆတွင်း · ၾၢႆႇ',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-medium text-[#121C1A] dark:text-[#E5ECE9]">
                      {tr(language, {
                        my: 'Google အကောင့် + PIN လော့ခ် အပိုလုံခြုံရေး',
                        en: 'Private Google account + optional PIN lock',
                        blk: 'Google အကောင့် + PIN လော့ခ် လုံႏခြုံႏရေꩻ',
                        shn: 'Google ဢၵွင်ႉ + လွၵ်ႉ PIN ႁူမ်ႇလူမ်ႈ',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#FACC15]/20 text-[#B45309] dark:text-[#FDE047] flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-medium text-[#121C1A] dark:text-[#E5ECE9]">
                      {tr(language, {
                        my: 'မြန်မာ · EN · ပအိုဝ်း · ရှမ်း ၄ ဘာသာ ပါဝင်သည်',
                        en: 'Burmese · English · Pa’O · Shan supported',
                        blk: 'မန်း · EN · ပအိုဝ်း · ဖြဝ်ꩻ ၄ ဘာႏသာႏပါ',
                        shn: 'မၢၼ်ႈ · EN · ပဢူဝ်း · တႆး 4 ၽႃႇသႃႇ',
                      })}
                    </span>
                  </div>
                </div>

                {error && (
                  <div className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 rounded-xl px-3.5 py-2.5 space-y-2 leading-relaxed">
                    <p>{error}</p>
                    {isWebViewBlocked && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={onEnterDeviceMode}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          <span>
                            {tr(language, {
                              my: 'ယခု ဖုန်းထဲတိုက်ရိုက်ဝင်သုံးမည်',
                              en: 'Enter Phone Vault Now',
                              blk: 'နွို့သုံꩻတိုက်ရိုက်ဖုန်းကို',
                              shn: 'ၶဝ်ႈၸႂ်ႉၵမ်းသိုဝ်ႈၼႂ်းၾူၼ်း',
                            })}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        {!getLiveWebAppUrl().isFallbackUnpublished ? (
                          <a
                            href={getLiveWebAppUrl().url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>
                              {tr(language, {
                                my: 'Chrome ဖြင့်ဖွင့်မည်',
                                en: 'Open in Chrome',
                                blk: 'ဗွောင်တွမ်ႏ Chrome',
                                shn: 'ပိုတ်ႇၼႂ်း Chrome',
                              })}
                            </span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDownloadOpen(true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-white/80 dark:bg-black/20 text-[#991B1B] dark:text-red-200 text-[11px] font-semibold cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>
                              {tr(language, {
                                my: 'Web / PWA လမ်းညွှန်',
                                en: 'Web / PWA Guide',
                                blk: 'လမ်းညွှန် Web / PWA',
                                shn: 'ၶေႃႈၼႄႉၼမ်း Web / PWA',
                              })}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Animated 4-Color LED Google Sign-In Button */}
                <div className="led-box-vivid rounded-2xl mt-2">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleGoogleSignIn}
                    className="w-full min-h-[54px] px-4 rounded-[13.5px] bg-[#0B1714] hover:bg-[#112420] dark:bg-[#07100E] dark:hover:bg-[#0D1E1A] disabled:opacity-60 text-white text-[14px] font-bold inline-flex items-center justify-center gap-3 transition-all active:scale-[0.985] cursor-pointer"
                  >
                    {signingIn ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#4ADE80]" />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                          />
                        </svg>
                      </span>
                    )}
                    <span className="text-3d-white">
                      {signingIn
                        ? tr(language, {
                            my: 'ဝင်ရောက်နေပါသည်...',
                            en: 'Signing in...',
                            blk: 'အဝ်ႏနွို့နေသွူ...',
                            shn: 'တိုၵ်ႉၶဝ်ႈယူႇၶႃႈ...',
                          })
                        : tr(language, {
                            my: 'Google အကောင့်ဖြင့် ဝင်ရောက်မည်',
                            en: 'Continue with Google',
                            blk: 'နွို့တွမ်ႏ Google အကောင့်',
                            shn: 'ၶဝ်ႈၸႂ်ႉတင်း Google ဢၵွင်ႉ',
                          })}
                    </span>
                  </button>
                </div>

                {/* Instant Private Phone / Offline Vault Entry (Always works inside Android APK!) */}
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="flex-1 h-px bg-black/10 dark:bg-white/12" />
                  <span className="text-[10.5px] font-semibold text-[#647470] dark:text-[#8FA09B]">
                    {tr(language, { my: 'သို့မဟုတ်', en: 'OR', blk: 'မွေးတဝ်းတဲ့', shn: 'ဢမ်ႇၼၼ်' })}
                  </span>
                  <span className="flex-1 h-px bg-black/10 dark:bg-white/12" />
                </div>

                <button
                  type="button"
                  onClick={onEnterDeviceMode}
                  className="btn-3d w-full min-h-[46px] px-3.5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.985]"
                >
                  <Lock className="w-4 h-4 shrink-0 text-[#4ADE80]" />
                  <span className="text-3d-white">
                    {tr(language, {
                      my: 'ဖုန်းထဲတွင် တိုက်ရိုက်ဝင်သုံးမည် (APK / Offline)',
                      en: 'Continue on This Phone (APK / Offline)',
                      blk: 'နွို့သုံꩻတိုက်ရိုက်ဖုန်းကို (APK / Offline)',
                      shn: 'ၶဝ်ႈၸႂ်ႉၵမ်းသိုဝ်ႈၼႂ်းၾူၼ်း (APK / Offline)',
                    })}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 opacity-90" />
                </button>
              </div>
            </div>
          </div>

          {/* Prominent Download & Share Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="led-box-slim rounded-xl">
              <button
                type="button"
                onClick={() => setDownloadOpen(true)}
                className={`w-full min-h-[44px] px-3 rounded-[10.5px] ${bg.cardLight} ${bg.cardDark} hover:opacity-95 text-[#0F5C4D] dark:text-[#4ADE80] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="text-3d">Download</span>
              </button>
            </div>
            <div className="led-box-slim rounded-xl">
              <button
                type="button"
                onClick={() => void shareSmartIdApp(language, showToast)}
                className={`w-full min-h-[44px] px-3 rounded-[10.5px] ${bg.cardLight} ${bg.cardDark} hover:opacity-95 text-[#2563EB] dark:text-[#60A5FA] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer`}
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span className="text-3d">
                  {tr(language, {
                    my: 'Share မျှဝေ',
                    en: 'Share App',
                    blk: 'Share App',
                    shn: 'Share App',
                  })}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer reassurance + About Us / Contact Us */}
        <div className="space-y-2 pb-1 text-center">
          <div className="flex items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F5C4D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>About Us</span>
            </button>
            <span className="text-black/20 dark:text-white/20 text-xs">·</span>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Contact Us</span>
            </button>
          </div>
          <p className="text-[11px] text-[#52605D] dark:text-[#8E9E9A] leading-relaxed">
            {COPY.privacyNote[language]}
          </p>
        </div>

        {/* Bottom LED hairline */}
        <div className="led-line-bar absolute bottom-0 left-0 right-0" />
      </div>

      <AboutContactModal
        open={aboutOpen}
        language={language}
        onClose={() => setAboutOpen(false)}
        onToast={showToast}
      />

      <DownloadHubModal
        open={downloadOpen}
        language={language}
        onClose={() => setDownloadOpen(false)}
        onToast={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 led-box-slim rounded-xl max-w-[320px]"
        >
          <div className="px-4 py-2 rounded-[10.5px] bg-[#0B1714] dark:bg-[#F1F5F3] text-white dark:text-[#121C1A] text-xs font-semibold text-center">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
