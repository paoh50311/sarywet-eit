import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import type { Language } from '../types/vault';
import { tr } from '../lib/i18n';
import { getConfiguredApiBase } from '../lib/apiClient';
import {
  isCapacitorNative,
  useOnlineStatus,
  usePWAInstall,
} from '../hooks/usePWAInstall';

export const SHARED_APP_URL =
  'https://ais-pre-vvujh74zsmn5ichjiasegi-592987254268.asia-northeast1.run.app';
export const APK_RELEASES_URL =
  'https://github.com/paoh50311/sarywet-eit/releases/latest';

export function getLiveWebAppUrl(): { url: string; isFallbackUnpublished: boolean } {
  if (typeof window !== 'undefined') {
    const { protocol, hostname, origin } = window.location;
    if (
      !isCapacitorNative() &&
      protocol === 'https:' &&
      hostname !== 'localhost' &&
      !hostname.startsWith('ais-dev-')
    ) {
      return { url: origin, isFallbackUnpublished: false };
    }
  }

  const configured = getConfiguredApiBase();
  if (configured && configured !== SHARED_APP_URL) {
    try {
      const parsed = new URL(configured);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname !== 'localhost' &&
        !parsed.hostname.startsWith('ais-dev-') &&
        parsed.origin !== SHARED_APP_URL
      ) {
        return { url: configured, isFallbackUnpublished: false };
      }
    } catch {
      // Fall through to default URL
    }
  }

  return { url: SHARED_APP_URL, isFallbackUnpublished: true };
}

export function getShareAppUrl(): string {
  const live = getLiveWebAppUrl();
  return live.isFallbackUnpublished ? APK_RELEASES_URL : live.url;
}

export async function shareSmartIdApp(
  language: Language,
  onToast?: (msg: string) => void
): Promise<void> {
  const url = getShareAppUrl();
  const title = 'Smart ID';
  const text = tr(language, {
    my: 'Smart ID — မှတ်ပုံတင်၊ အိမ်ထောင်စုဇယားနဲ့ မှတ်စုတွေကို လုံခြုံစွာ သိမ်းဆည်းနိုင်တဲ့ ကိုယ်ပိုင်အက်ပ်',
    en: 'Smart ID — Keep your NRC, Household List & Private Notes safely in one place.',
    blk: 'Smart ID — သိမ်ꩻခါꩻမတ်ပုံတင်၊ လမ်းသားစာႏရင်ꩻတွမ်ႏ မတ်တောင်ꩻ လုံႏခြုံႏသွူ။',
    shn: 'Smart ID — သိမ်းဝႆႉမၢႆၾၢင်၊ သဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်း လႄႈ မၢႆတွင်း ႁူမ်ႇလူမ်ႈၶႃႈ။',
  });

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    onToast?.(
      tr(language, {
        my: 'Smart ID လင့်ခ် ကူးယူပြီးပါပြီ — သူငယ်ချင်းများထံ ပို့ပေးနိုင်ပါပြီ။',
        en: 'Smart ID link copied — ready to paste and share!',
        blk: 'ကူးထွူလဲဉ်း Smart ID လင့်ခ် — ပသာဖေႏသွꩻခွဖုံႏလꩻလဲဉ်းသွူ။',
        shn: 'ၵူးဢဝ်လိင်ႉ Smart ID ယဝ်ႉ — သူင်ႇပၼ်ဢူၺ်းၵေႃႉလႆႈယဝ်ႉၶႃႈ။',
      })
    );
  } catch {
    onToast?.(url);
  }
}

interface DownloadHubModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

export function DownloadHubModal({
  open,
  language,
  onClose,
  onToast,
}: DownloadHubModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedApk, setCopiedApk] = useState(false);

  if (!open) return null;

  const liveWeb = getLiveWebAppUrl();
  const currentHttpsOrigin =
    typeof window !== 'undefined' &&
    !isCapacitorNative() &&
    window.location.protocol === 'https:' &&
    window.location.hostname !== 'localhost'
      ? window.location.origin
      : null;
  const browserOpenUrl = !liveWeb.isFallbackUnpublished
    ? liveWeb.url
    : currentHttpsOrigin;
  const copyTargetUrl = browserOpenUrl || APK_RELEASES_URL;
  const inIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const handleCopyApkUrl = async () => {
    try {
      await navigator.clipboard.writeText(APK_RELEASES_URL);
      setCopiedApk(true);
      window.setTimeout(() => setCopiedApk(false), 1800);
      onToast?.(
        tr(language, {
          my: 'APK Releases လင့်ခ် ကူးယူပြီးပါပြီ။',
          en: 'APK Releases link copied.',
          blk: 'ကူးထွူလဲဉ်း APK Releases လင့်ခ်သွူ။',
          shn: 'ၵူးဢဝ်လိင်ႉ APK Releases ယဝ်ႉၶႃႈ။',
        })
      );
    } catch {
      onToast?.(APK_RELEASES_URL);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(copyTargetUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
      onToast?.(
        tr(language, {
          my: browserOpenUrl
            ? 'Web App လင့်ခ် ကူးယူပြီးပါပြီ။ Chrome တွင် ဖွင့်နိုင်ပါသည်။'
            : 'APK Releases လင့်ခ် ကူးယူပြီးပါပြီ။',
          en: browserOpenUrl
            ? 'Web App link copied. Open it in Chrome or Safari.'
            : 'APK Releases link copied.',
          blk: browserOpenUrl
            ? 'ကူးထွူလဲဉ်း Web App လင့်ခ်သွူ။ ဗွောင် Chrome ကိုသွော့။'
            : 'ကူးထွူလဲဉ်း APK Releases လင့်ခ်သွူ။',
          shn: browserOpenUrl
            ? 'ၵူးဢဝ်လိင်ႉ Web App ယဝ်ႉၶႃႈ။ ပိုတ်ႇၼႂ်း Chrome လႆႈၶႃႈ။'
            : 'ၵူးဢဝ်လိင်ႉ APK Releases ယဝ်ႉၶႃႈ။',
        })
      );
    } catch {
      onToast?.(copyTargetUrl);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Download & Install Smart ID"
    >
      <div
        className="w-full max-w-[388px] max-h-[88dvh] overflow-y-auto led-box-vivid rounded-[22px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-[19.5px] bg-[#F4F7F6] dark:bg-[#0B1613] p-4 space-y-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
              <Download className="w-4 h-4 text-[#22C55E]" />
              <span>
                {tr(language, {
                  my: 'Download & ဖုန်းထဲထည့်သွင်းရန်',
                  en: 'Download & Install App',
                  blk: 'Download & သော့ꩻဖုန်းကို',
                  shn: 'Download & သႂ်ႇၼႂ်းၾူၼ်း',
                })}
              </span>
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/8 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/20 flex items-center justify-center text-[#121C1A] dark:text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Option 1: Direct Android APK Download from GitHub Releases */}
          <div className="led-box-slim rounded-2xl">
            <div className="rounded-[14.5px] bg-white dark:bg-[#101E1A] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#121C1A] dark:text-white text-3d">
                  {tr(language, {
                    my: '၁။ Android APK ဒေါင်းလုဒ် (GitHub Releases)',
                    en: '1. Download Android APK (Releases)',
                    blk: '၁။ ဒေါင်းလုဒ် Android APK (Releases)',
                    shn: '1. လူတ်ႇဢဝ် Android APK (Releases)',
                  })}
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80]">
                  .APK
                </span>
              </div>
              <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
                {tr(language, {
                  my: 'GitHub Releases မှ smart-id-debug.apk ကို zip မဖြည်ဘဲ တိုက်ရိုက်ဒေါင်းလုဒ်ဆွဲ Install လုပ်နိုင်ပါသည်။',
                  en: 'Download smart-id-debug.apk directly from GitHub Releases without unzipping.',
                  blk: 'ဒေါင်းလုဒ် smart-id-debug.apk တိုက်ရိုက် GitHub Releases ကိုသွူ။',
                  shn: 'လူတ်ႇဢဝ် smart-id-debug.apk ၵမ်းသိုဝ်ႈၼႂ်း GitHub Releases ၶႃႈ။',
                })}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={APK_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d flex-1 min-h-[40px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 text-3d-white"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {tr(language, {
                      my: 'APK ဒေါင်းလုဒ် ဖွင့်ရန်',
                      en: 'Download APK',
                      blk: 'ဗွောင် APK ဒေါင်းလုဒ်',
                      shn: 'ပိုတ်ႇလူတ်ႇ APK',
                    })}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyApkUrl()}
                  className="min-h-[40px] px-2.5 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#142520] text-[11px] font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
                  aria-label="Copy APK link"
                >
                  {copiedApk ? (
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedApk
                      ? tr(language, { my: 'ကူးပြီး', en: 'Copied', blk: 'ကူးထွူ', shn: 'ၵူးယဝ်ႉ' })
                      : tr(language, { my: 'ကူး', en: 'Copy', blk: 'ကူး', shn: 'ၵူး' })}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Option 2: Direct Browser Install (Best for Google Login!) */}
          <div className="led-box-slim rounded-2xl">
            <div className="rounded-[14.5px] bg-white dark:bg-[#101E1A] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#121C1A] dark:text-white text-3d">
                  {tr(language, {
                    my: '၂။ ဖုန်းမျက်နှာပြင်ပေါ် တိုက်ရိုက်တင်ရန် (PWA)',
                    en: '2. Add to Home Screen (Recommended)',
                    blk: '၂။ ဒင်ႏဖုန်းမျက်နှာပြင်ႏ (PWA)',
                    shn: '2. သႂ်ႇၼိူဝ်ၼႃႈၾူၼ်း (PWA)',
                  })}
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#60A5FA]">
                  {tr(language, { my: 'အလွယ်ဆုံး', en: 'Easy', blk: 'ယိုꩻသွတ်ꩻ', shn: 'ငၢႆႈသုတ်း' })}
                </span>
              </div>

              <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
                {tr(language, {
                  my: 'Google Login ချောချောမွေ့မွေ့ ဝင်နိုင်ပြီး Offline ပါ အလုပ်လုပ်ပါသည်။',
                  en: 'Instant Google Sign-In, full-screen icon, and offline access.',
                  blk: 'Google Login နွို့ယိုꩻယိုꩻထွူ အော့ဖ်လိုင်းတဲ့ သုံꩻလꩻသွူ။',
                  shn: 'ၶဝ်ႈ Google Login ငၢႆႈငႅမ်ႈ လႄႈ ၸႂ်ႉဢွပ်ႉလၢႆးလႆႈၶႃႈ။',
                })}
              </p>

              {liveWeb.isFallbackUnpublished && !browserOpenUrl && (
                <p className="text-[10.5px] leading-relaxed rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-900 dark:text-amber-200 px-2.5 py-2">
                  {tr(language, {
                    my: 'မှတ်ချက် — Public Web link မထုတ်ရသေးပါ။ Publish လုပ်ပြီး ရလာသော https:// လင့်ခ်ကို Settings → Server URL တွင် သိမ်းထားပါက Chrome ဖြင့် တိုက်ရိုက်ဖွင့်နိုင်ပါမည်။',
                    en: 'Note: No public web URL is saved yet. After publishing your web app, save its https:// URL in Settings to enable 1-tap Chrome opening.',
                    blk: 'မတ်တောင်ꩻ — တထုတ်ဒွိုန်း Public Web link သွူ။ Publish ထွူ သိမ်ꩻ https:// လင့်ခ် Settings ကိုမꩻ ဗွောင် Chrome လꩻသွူ။',
                    shn: 'မၢႆတွင်း — ပႆႇမီး Public Web link ၶႃႈ။ Publish ယဝ်ႉ သိမ်းလိင်ႉ https:// ၼႂ်း Settings ၸင်ႇပိုတ်ႇ Chrome လႆႈၶႃႈ။',
                  })}
                </p>
              )}

              {isInstallable && !isInstalled ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) {
                      onToast?.(
                        tr(language, {
                          my: 'ဖုန်းမျက်နှာပြင်ပေါ် Smart ID ထည့်သွင်းပြီးပါပြီ။',
                          en: 'Smart ID added to your home screen!',
                          blk: 'သော့ꩻထွူလဲဉ်း Smart ID ဖုန်းကိုသွူ။',
                          shn: 'သႂ်ႇ Smart ID ၼိူဝ်ၾူၼ်းယဝ်ႉၶႃႈ။',
                        })
                      );
                      onClose();
                    }
                  }}
                  className="btn-3d w-full min-h-[40px] px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer text-3d-white"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>
                    {tr(language, {
                      my: 'ယခု Install နှိပ်ထည့်မည်',
                      en: 'Install Now (1-Tap)',
                      blk: 'နျꩻ Install ယိုခါ',
                      shn: 'တဵၵ်း Install ၵမ်းလဵဝ်',
                    })}
                  </span>
                </button>
              ) : (
                <div className="space-y-2">
                  {(inIframe || isCapacitorNative()) && browserOpenUrl && (
                    <a
                      href={browserOpenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-3d w-full min-h-[38px] px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 text-3d-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isIOS
                          ? tr(language, {
                              my: 'Safari ဖြင့် ဖွင့်ရန်',
                              en: 'Open in Safari',
                              blk: 'ဗွောင်တွမ်ႏ Safari',
                              shn: 'ပိုတ်ႇၼႂ်း Safari',
                            })
                          : tr(language, {
                              my: 'Chrome ဖြင့် ဖွင့်ရန်',
                              en: 'Open in Chrome',
                              blk: 'ဗွောင်တွမ်ႏ Chrome',
                              shn: 'ပိုတ်ႇၼႂ်း Chrome',
                            })}
                      </span>
                    </a>
                  )}

                  <ol className="text-[11px] text-[#2B3936] dark:text-[#D5E1DD] space-y-1 list-decimal pl-4 leading-relaxed">
                    {isIOS ? (
                      <>
                        <li>
                          {tr(language, {
                            my: 'Safari တွင် လင့်ခ်ကို ဖွင့်ပြီး Share ခလုတ်နှိပ်ပါ။',
                            en: 'Open the link in Safari and tap the Share icon.',
                            blk: 'ဗွောင် Safari ကိုထွူ နျꩻ Share သွော့။',
                            shn: 'ပိုတ်ႇၼႂ်း Safari သေ တဵၵ်း Share ၶႃႈ။',
                          })}
                        </li>
                        <li>
                          {tr(language, {
                            my: 'Add to Home Screen → Add ကို နှိပ်ပါ။',
                            en: 'Tap Add to Home Screen → Add.',
                            blk: 'နျꩻ Add to Home Screen → Add သွော့။',
                            shn: 'တဵၵ်း Add to Home Screen → Add ၶႃႈ။',
                          })}
                        </li>
                      </>
                    ) : (
                      <>
                        <li>
                          {tr(language, {
                            my: 'Chrome တွင် App လင့်ခ်ကို ဖွင့်ပါ။',
                            en: 'Open the app link in Google Chrome.',
                            blk: 'ဗွောင် App လင့်ခ် Google Chrome ကိုသွော့။',
                            shn: 'ပိုတ်ႇလိင်ႉ App ၼႂ်း Google Chrome ၶႃႈ။',
                          })}
                        </li>
                        <li>
                          {tr(language, {
                            my: 'အပေါ်ညာဘက် (⋮) → Install app / Add to Home screen နှိပ်ပါ။',
                            en: 'Tap (⋮) menu → Install app or Add to Home screen.',
                            blk: 'နျꩻ (⋮) → Install app ဟဲ့ꩻ Add to Home screen သွော့။',
                            shn: 'တဵၵ်း (⋮) → Install app ဢမ်ႇၼၼ် Add to Home screen ၶႃႈ။',
                          })}
                        </li>
                      </>
                    )}
                  </ol>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="min-h-[36px] px-2.5 rounded-lg border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#142520] text-[11px] font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedUrl ? (
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedUrl
                      ? tr(language, { my: 'ကူးပြီး', en: 'Copied', blk: 'ကူးထွူ', shn: 'ၵူးယဝ်ႉ' })
                      : tr(language, { my: 'လင့်ခ်ကူး', en: 'Copy Link', blk: 'ကူးလင့်ခ်', shn: 'ၵူးလိင်ႉ' })}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void shareSmartIdApp(language, onToast)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#142520] text-[11px] font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>
                    {tr(language, { my: 'Share မျှဝေ', en: 'Share App', blk: 'Share ဖေႏ', shn: 'Share ပၼ်' })}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'menu' | 'card' | 'link';
  onInstalled?: () => void;
  onToast?: (msg: string) => void;
}

export function PWAInstallButton({
  language,
  variant = 'card',
  onInstalled,
  onToast,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showHub, setShowHub] = useState(false);

  const handleOpen = async () => {
    if (isInstallable && !isInstalled && variant === 'card') {
      const ok = await install();
      if (ok) {
        onInstalled?.();
        return;
      }
    }
    setShowHub(true);
  };

  return (
    <>
      {variant === 'menu' && (
        <div className="grid grid-cols-2 gap-1.5 py-1">
          <button
            type="button"
            onClick={() => void handleOpen()}
            className="min-h-[36px] px-2 rounded-lg bg-[#0F5C4D]/12 dark:bg-[#22C55E]/15 text-[#0F5C4D] dark:text-[#4ADE80] hover:bg-[#0F5C4D]/20 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Download</span>
          </button>
          <button
            type="button"
            onClick={() => void shareSmartIdApp(language, onToast)}
            className="min-h-[36px] px-2 rounded-lg bg-[#3B82F6]/12 dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#3B82F6]/20 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Share</span>
          </button>
        </div>
      )}

      {variant === 'card' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowHub(true)}
            className="btn-3d min-h-[42px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {tr(language, {
                my: 'Download / Install',
                en: 'Download',
                blk: 'Download',
                shn: 'Download',
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void shareSmartIdApp(language, onToast)}
            className="btn-3d min-h-[42px] px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>
              {tr(language, {
                my: 'Share မျှဝေ',
                en: 'Share App',
                blk: 'Share App',
                shn: 'Share App',
              })}
            </span>
          </button>
        </div>
      )}

      {variant === 'link' && (
        <button
          type="button"
          onClick={() => setShowHub(true)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A] dark:text-[#4ADE80] hover:underline cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download App</span>
        </button>
      )}

      <DownloadHubModal
        open={showHub}
        language={language}
        onClose={() => setShowHub(false)}
        onToast={onToast}
      />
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
