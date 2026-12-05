import { useRef, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Download,
  Lock,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type as TypeIcon,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  BgPreset,
  HouseholdRecord,
  Language,
  NrcRecord,
  PrivateNote,
  VaultDocument,
  VaultSettings,
} from '../types/vault';
import { formatBytes } from '../data/nrcCatalog';
import { estimateVaultStorage, hashPin } from '../lib/vaultStorage';
import { LANGUAGES, tr } from '../lib/i18n';
import { BG_PRESETS } from '../lib/themePresets';
import {
  getBuildApiBase,
  getConfiguredApiBase,
  normalizeApiBaseUrl,
  saveApiBaseOverride,
} from '../lib/apiClient';
import { AboutContactCards } from './AboutContactSection';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  userEmail: string;
  userName: string;
  userPhoto: string | null;
  isCloudMode?: boolean;
  nrcs: NrcRecord[];
  households: HouseholdRecord[];
  notes: PrivateNote[];
  docs: VaultDocument[];
  settings: VaultSettings;
  isSyncing: boolean;
  onUpdateSettings: (next: VaultSettings) => void;
  onSyncNow: () => void;
  onLockNow: () => void;
  onSignOut: () => void;
  onImportBackup: (data: {
    nrcs: NrcRecord[];
    households: HouseholdRecord[];
    notes?: PrivateNote[];
  }) => void;
  onRestoreSamples: () => void;
  onResetAll: () => void;
  onToast: (message: string) => void;
}

export function SettingsView({
  userEmail,
  userName,
  userPhoto,
  isCloudMode = true,
  nrcs,
  households,
  notes,
  docs,
  settings,
  isSyncing,
  onUpdateSettings,
  onSyncNow,
  onLockNow,
  onSignOut,
  onImportBackup,
  onRestoreSamples,
  onResetAll,
  onToast,
}: SettingsViewProps) {
  const language = settings.language;
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [showServerUrl, setShowServerUrl] = useState(false);
  const [apiUrlDraft, setApiUrlDraft] = useState(() => getConfiguredApiBase());
  const importRef = useRef<HTMLInputElement | null>(null);

  const usedBytes = estimateVaultStorage(docs);

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPin.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      setPinError(
        tr(language, {
          my: 'PIN နံပါတ်သည် ဂဏန်း ၄ လုံးမှ ၆ လုံးအတွင်း ဖြစ်ရပါမည်။',
          en: 'PIN must be 4 to 6 numeric digits.',
          blk: 'PIN ဂဏန်ꩻနဝ်ꩻ အဝ်ႏဗာႏ ၄ ဖြုံႏဗꩻ ၆ ဖြုံႏသွူ။',
          shn: 'မၢႆ PIN တေလႆႈမီး 4 တူဝ်ထိုင် 6 တူဝ်ၶႃႈ။',
        })
      );
      return;
    }
    if (cleaned !== confirmPin.trim()) {
      setPinError(
        tr(language, {
          my: 'PIN နှစ်ခု မတူညီပါ။',
          en: 'PIN confirmation does not match.',
          blk: 'PIN နီဗာႏ ဗွိုန်ပီတဝ်း။',
          shn: 'မၢႆ PIN သွင်ဢၼ် ဢမ်ႇမိူၼ်ၵၼ်ၶႃႈ။',
        })
      );
      return;
    }
    const pinHash = await hashPin(cleaned);
    onUpdateSettings({ ...settings, pinHash });
    setNewPin('');
    setConfirmPin('');
    setPinError(null);
    onToast(
      tr(language, {
        my: 'PIN လော့ခ် ဖွင့်လှစ်သိမ်းဆည်းပြီးပါပြီ။',
        en: 'App Lock PIN enabled.',
        blk: 'ဗွောင်သိမ်ꩻထွူလဲဉ်း PIN လော့ခ်သွူ။',
        shn: 'ပိုတ်ႇသိမ်းလွၵ်ႉ PIN ယဝ်ႉၶႃႈ။',
      })
    );
  };

  const handleRemovePin = () => {
    onUpdateSettings({ ...settings, pinHash: null });
    onToast(
      tr(language, {
        my: 'PIN လော့ခ် ဖယ်ရှားပြီးပါပြီ။',
        en: 'App Lock PIN removed.',
        blk: 'ထုတ်ထိုꩻလဲဉ်း PIN လော့ခ်သွူ။',
        shn: 'ထွၼ်ပႅတ်ႈလွၵ်ႉ PIN ယဝ်ႉၶႃႈ။',
      })
    );
  };

  const handleExportJson = () => {
    const payload = {
      app: 'smart-id',
      version: 2,
      exportedAt: new Date().toISOString(),
      nrcs,
      households,
      notes,
      documentSummaries: docs.map((d) => ({
        title: d.title,
        fileName: d.fileName,
        category: d.category,
        uploadedAt: d.uploadedAt,
        analysis: d.analysis,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-id-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(
      tr(language, {
        my: 'အရန်သိမ်းဆည်းဖိုင် (.json) ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ။',
        en: 'Backup JSON downloaded.',
        blk: 'ဒေါင်းလုဒ်ထွူလဲဉ်း ဖိုင်အရံႏ (.json) သွူ။',
        shn: 'လူတ်ႇဢဝ်ၾၢႆႇသိမ်းဝႆႉ (.json) ယဝ်ႉၶႃႈ။',
      })
    );
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        nrcs?: unknown;
        households?: unknown;
        notes?: unknown;
      };
      if (!Array.isArray(parsed.nrcs) || !Array.isArray(parsed.households)) {
        onToast(
          tr(language, {
            my: 'အရန်သိမ်းဖိုင် ပုံစံ မမှန်ကန်ပါ။',
            en: 'Invalid backup JSON file.',
            blk: 'ဖိုင်အရံႏပုံႏစံႏ မဲဉ်ႏတဝ်း။',
            shn: 'ပိူင်ၾၢႆႇဢမ်ႇမၢၼ်ႇမႅၼ်ႈၶႃႈ။',
          })
        );
        return;
      }
      onImportBackup({
        nrcs: parsed.nrcs as NrcRecord[],
        households: parsed.households as HouseholdRecord[],
        notes: Array.isArray(parsed.notes) ? (parsed.notes as PrivateNote[]) : undefined,
      });
      onToast(
        tr(language, {
          my: 'အရန်သိမ်းအချက်အလက်များကို ပြန်လည်ထည့်သွင်းပြီးပါပြီ။',
          en: 'Backup restored to your Google account.',
          blk: 'သော့ꩻချာထွူလဲဉ်း အချက်အလက်အရံႏသွူ။',
          shn: 'သႂ်ႇၶိုၼ်းၶေႃႈမုၼ်းယဝ်ႉတူဝ်ႈၶႃႈ။',
        })
      );
    } catch {
      onToast(
        tr(language, {
          my: 'ဖိုင်ကို ဖတ်ရှုမရပါ။',
          en: 'Could not parse backup file.',
          blk: 'ဖတ်ဖိုင်လꩻတဝ်း။',
          shn: 'ဢၢၼ်ႇၾၢႆႇဢမ်ႇလႆႈၶႃႈ။',
        })
      );
    }
  };

  const setLanguage = (lang: Language) => {
    onUpdateSettings({ ...settings, language: lang });
  };

  const setBgPreset = (preset: BgPreset) => {
    onUpdateSettings({ ...settings, bgPreset: preset });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-extrabold text-[#121C1A] dark:text-white text-3d-hero">
          {tr(language, {
            my: 'လုံခြုံရေးနှင့် အပြင်အဆင်',
            en: 'Security & Appearance',
            blk: 'လုံႏခြုံႏရေꩻတွမ်ႏ အပြင်အဆင်',
            shn: 'လွင်ႈႁူမ်ႇလူမ်ႈ လႄႈ ႁၢင်ႈၽၢင်',
          })}
        </h1>
        <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
          {tr(language, {
            my: 'သင့် Google အကောင့်၊ အရောင်၊ LED မီး၊ 3D စာလုံးနှင့် ဘာသာစကား။',
            en: 'Google account, colors, LED glow, 3D typography & languages.',
            blk: 'Google အကောင့်၊ အရောင်ႏ၊ LED မေႏ၊ 3D လိတ်ဖြုံႏတွမ်ႏ ဘာႏသာႏငဝ်းငွါ။',
            shn: 'Google ဢၵွင်ႉ၊ သီပိုၼ်ႉလင်၊ ၾႆး LED၊ တူဝ်လိၵ်ႈ 3D လႄႈ ၽႃႇသႃႇ။',
          })}
        </p>
      </div>

      {/* Connected Google Profile Card with LED Ring */}
      <section className="led-box-vivid rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[13.5px] p-4 space-y-3">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="led-ring w-13 h-13">
                {userPhoto ? (
                  <img
                    src={userPhoto}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#0F5C4D] text-white font-extrabold flex items-center justify-center">
                    {userName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#22C55E] text-white border-2 border-white dark:border-[#101E1A] flex items-center justify-center">
                <BadgeCheck className="w-3 h-3" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-[#121C1A] dark:text-white truncate text-3d">
                {userName}
              </p>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] truncate font-mono">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSyncNow}
              className="flex-1 min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>
                {isCloudMode
                  ? tr(language, {
                      my: 'ပြန်ချိတ်ဆက်',
                      en: 'Sync Cloud',
                      blk: 'ချိတ်ဆက်ယင်း',
                      shn: 'ၵပ်းသိုပ်ႇၶိုၼ်း',
                    })
                  : tr(language, {
                      my: 'Google ဝင်ရန်',
                      en: 'Sign in Google',
                      blk: 'နွို့ Google',
                      shn: 'ၶဝ်ႈ Google',
                    })}
              </span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="flex-1 min-h-[42px] px-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#101E1A] hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold text-[#DC2626] dark:text-red-400 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {tr(language, {
                  my: 'အကောင့်ထွက်',
                  en: 'Sign Out',
                  blk: 'ထန်ႏအကောင့်',
                  shn: 'ဢွၵ်ႇဢၵွင်ႉ',
                })}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Background Color Picker (8 Presets) */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
              <Palette className="w-4 h-4 text-[#3B82F6]" />
              <span>
                {tr(language, {
                  my: 'နောက်ခံအရောင် ရွေးချယ်ရန်',
                  en: 'Background Color Theme',
                  blk: 'လွိုက်အရောင်ႏခင်ႏလမ်း',
                  shn: 'လိူၵ်ႈသီပိုၼ်ႉလင်',
                })}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {BG_PRESETS.map((preset) => {
              const selected = preset.id === settings.bgPreset;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBgPreset(preset.id)}
                  className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    selected
                      ? 'border-[#22C55E] bg-[#22C55E]/10 dark:bg-[#22C55E]/15 scale-[1.02]'
                      : 'border-black/8 dark:border-white/10 bg-[#F6F8F7]/80 dark:bg-white/4'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shadow-xs"
                    style={{
                      background: `linear-gradient(135deg, ${preset.swatch}, ${preset.swatchDark})`,
                    }}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                  </span>
                  <span className="text-[10px] font-semibold text-[#121C1A] dark:text-[#DCE4E1] truncate max-w-full">
                    {preset.labels[language]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Light/Dark, LED Glow, 3D Text, 4 Languages & Privacy Mask */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] divide-y divide-black/8 dark:divide-white/10">
          {/* Light / Dark */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'အလင်း / အမှောင်',
                  en: 'Light / Dark',
                  blk: 'အလေ / အခေ့ꩻ',
                  shn: 'လႅင်း / လပ်း',
                })}
              </h2>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-black/5 dark:bg-white/8 rounded-xl">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#121C1A] shadow-xs'
                    : 'text-[#52605D] dark:text-[#9AA8A4]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                <span>{tr(language, { my: 'အလင်း', en: 'Light', blk: 'အလေ', shn: 'လႅင်း' })}</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-[#52605D] dark:text-[#9AA8A4]'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>{tr(language, { my: 'အမှောင်', en: 'Dark', blk: 'အခေ့ꩻ', shn: 'လပ်း' })}</span>
              </button>
            </div>
          </div>

          {/* 4-Color LED Glow Switch */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
                <Sparkles className="w-4 h-4 text-[#22C55E]" />
                <span>
                  {tr(language, {
                    my: 'LED မီးဘောင် (စိမ်း/နီ/ဝါ/ပြာ)',
                    en: '4-Color LED Borders',
                    blk: 'LED မေႏဘောင် (၄ ရောင်ႏ)',
                    shn: 'ၾႆး LED ၶွပ်ႇ (4 သီ)',
                  })}
                </span>
              </h2>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
                {tr(language, {
                  my: 'ကတ်နှင့် စာကွက်ဘေးများတွင် LED မီးလှည့်ပတ်ပေးမည်။',
                  en: 'Animated green, yellow, red, and blue neon edges.',
                  blk: 'အွဉ်ႏတလေ့ꩻ LED မေႏ အချို/အတနျာႏ/အတသီႏ/အသွမ်ႏ။',
                  shn: 'ပိုတ်ႇၾႆး LED သီၶဵဝ်/လႅင်/လိူင်/သွမ်ႇ တီႈၶွပ်ႇမၼ်း။',
                })}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.ledEnabled}
              onClick={() =>
                onUpdateSettings({ ...settings, ledEnabled: !settings.ledEnabled })
              }
              className={`w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                settings.ledEnabled ? 'bg-[#22C55E]' : 'bg-[#C5D0CC] dark:bg-[#2E443E]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                  settings.ledEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 3D Typography Switch */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#121C1A] dark:text-white inline-flex items-center gap-1.5 text-3d">
                <TypeIcon className="w-4 h-4 text-[#3B82F6]" />
                <span>
                  {tr(language, {
                    my: '3D စာလုံးပုံစံ',
                    en: '3D Embossed Text',
                    blk: '3D လိတ်ဖြုံႏပုံႏစံႏ',
                    shn: 'တူဝ်လိၵ်ႈပိူင် 3D',
                  })}
                </span>
              </h2>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
                {tr(language, {
                  my: 'ခေါင်းစဉ်နှင့် ကိန်းဂဏန်းများကို 3D ကြွကြွလေး ပြသမည်။',
                  en: 'Crisp layered depth on titles & key numbers.',
                  blk: 'အွဉ်ႏနယ်ခေါင်းစဉ်တွမ်ႏ ဂဏန်ꩻ 3D ပုံႏစံႏ။',
                  shn: 'ၼႄႁူဝ်ၶေႃႈ လႄႈ တူဝ်ၼပ်ႉ ပိူင် 3D။',
                })}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.text3dEnabled}
              onClick={() =>
                onUpdateSettings({ ...settings, text3dEnabled: !settings.text3dEnabled })
              }
              className={`w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                settings.text3dEnabled ? 'bg-[#3B82F6]' : 'bg-[#C5D0CC] dark:bg-[#2E443E]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                  settings.text3dEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 4-Language Picker */}
          <div className="p-4 space-y-2.5">
            <div>
              <h2 className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'ဘာသာစကား (၄ ဘာသာ)',
                  en: 'Language (4 Languages)',
                  blk: 'ဘာႏသာႏငဝ်းငွါ (၄ ဘာႏသာႏ)',
                  shn: 'ၽႃႇသႃႇၵႂၢမ်း (4 ၽႃႇသႃႇ)',
                })}
              </h2>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
                {tr(language, {
                  my: 'မြန်မာ · English · ပအိုဝ်း · ရှမ်း (AI ပါ ပြောင်းပေးသည်)',
                  en: 'App interface & AI document output language.',
                  blk: 'မန်း · EN · ပအိုဝ်း · ဖြဝ်ꩻ (AI ပါပြောင်ꩻဖေႏ)',
                  shn: 'မၢၼ်ႈ · EN · ပဢူဝ်း · တႆး (AI ၵေႃႈလႅၵ်ႈပၼ်)',
                })}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGES.map((item) => {
                const active = settings.language === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                      active
                        ? 'bg-[#0F5C4D] text-white border-[#0F5C4D] shadow-xs'
                        : 'bg-[#F6F8F7] dark:bg-white/5 border-black/10 dark:border-white/10 text-[#121C1A] dark:text-[#DCE4E1]'
                    }`}
                  >
                    <span className="truncate">{item.native}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Privacy mask */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
                {tr(language, {
                  my: 'နံပါတ်နှင့် လိပ်စာ ဖုံးကွယ်ရန်',
                  en: 'Mask sensitive numbers',
                  blk: 'အွဉ်ႏဗဉ်ႏဂဏန်ꩻတွမ်ႏ လိပ်စာ',
                  shn: 'သိူင်ႇမၢႆလိၵ်ႈ လႄႈ တီႈယူႇ',
                })}
              </h2>
              <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
                {tr(language, {
                  my: 'လူကြားထဲတွင် မှတ်ပုံတင်ဂဏန်းများ ဖုံးပေးမည်။',
                  en: 'Hide NRC digits in public places.',
                  blk: 'အွဉ်ႏဗဉ်ႏဖေႏ မတ်ပုံတင်ဂဏန်ꩻ လိုꩻအာခြာ။',
                  shn: 'သိူင်ႇဝႆႉမၢႆၾၢင် မိူဝ်ႈမီးၼႂ်းၵူၼ်းၼမ်။',
                })}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.privacyMasked}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  privacyMasked: !settings.privacyMasked,
                })
              }
              className={`w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                settings.privacyMasked ? 'bg-[#0F5C4D]' : 'bg-[#C5D0CC] dark:bg-[#2E443E]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                  settings.privacyMasked ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* PIN Lock */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white flex items-center gap-1.5 text-3d">
              <ShieldCheck className="w-4 h-4 text-[#0F5C4D] dark:text-[#5EC4AD]" />
              <span>
                {tr(language, {
                  my: 'PIN လော့ခ် အပိုလုံခြုံရေး',
                  en: 'Extra PIN Lock',
                  blk: 'PIN လော့ခ် လုံႏခြုံႏရေꩻ',
                  shn: 'လွၵ်ႉ PIN ႁူမ်ႇလူမ်ႈထႅင်ႈ',
                })}
              </span>
            </h2>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] mt-0.5">
              {settings.pinHash
                ? tr(language, {
                    my: 'လက်ရှိတွင် PIN လော့ခ် ဖွင့်ထားပါသည်။',
                    en: 'PIN protection is active on your account.',
                    blk: 'ယိုခါ ဗွောင်ခါꩻ PIN လော့ခ်သွူ။',
                    shn: 'ပိုတ်ႇဝႆႉလွၵ်ႉ PIN ယူႇၶႃႈ။',
                  })
                : tr(language, {
                    my: 'ဖုန်းကို တခြားသူပေးကိုင်ရချိန်တွင် မမြင်စေရန် ဂဏန်း ၄–၆ လုံး PIN ထပ်ခံထားနိုင်ပါသည်။',
                    en: 'Add a 4–6 digit PIN to lock records even while signed in.',
                    blk: 'သော့ꩻခါꩻ PIN ဂဏန်ꩻ ၄–၆ ဖြုံႏ ယံကလုံႏခြုံႏထဲင်းသွော့။',
                    shn: 'သႂ်ႇလွၵ်ႉ PIN 4–6 တူဝ် တႃႇႁူမ်ႇလူမ်ႈထႅင်ႈၶႃႈ။',
                  })}
            </p>
          </div>

          {settings.pinHash ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLockNow}
                className="btn-3d flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F172A] dark:bg-[#0F5C4D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {tr(language, {
                    my: 'ယခု လော့ခ်ချ',
                    en: 'Lock Now',
                    blk: 'ပေ့ꩻယိုခါ',
                    shn: 'လွၵ်ႉၵမ်းလဵဝ်',
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={handleRemovePin}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-black/15 dark:border-white/15 text-xs font-semibold text-[#52605D] dark:text-[#9AA8A4] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>
                  {tr(language, {
                    my: 'PIN ဖြုတ်မည်',
                    en: 'Remove PIN',
                    blk: 'ထုတ်ထိုꩻ PIN',
                    shn: 'ထွၼ် PIN',
                  })}
                </span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSetPin} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder={tr(language, {
                    my: 'PIN အသစ်',
                    en: 'PIN (4–6)',
                    blk: 'PIN တသာ',
                    shn: 'PIN မႂ်ႇ',
                  })}
                  className="h-11 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#0B1613] text-sm text-[#121C1A] dark:text-[#ECF1EF] font-mono tracking-widest"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder={tr(language, {
                    my: 'ထပ်ရိုက်ပါ',
                    en: 'Confirm',
                    blk: 'တဲမ်းယင်း',
                    shn: 'သႂ်ႇထႅင်ႈ',
                  })}
                  className="h-11 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#0B1613] text-sm text-[#121C1A] dark:text-[#ECF1EF] font-mono tracking-widest"
                />
              </div>
              {pinError && (
                <p className="text-xs text-[#DC2626] dark:text-red-300">{pinError}</p>
              )}
              <button
                type="submit"
                className="btn-3d w-full min-h-[42px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-3d-white"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {tr(language, {
                    my: 'PIN လော့ခ် ဖွင့်မည်',
                    en: 'Enable PIN Lock',
                    blk: 'ဗွောင် PIN လော့ခ်',
                    shn: 'ပိုတ်ႇလွၵ်ႉ PIN',
                  })}
                </span>
              </button>
            </form>
          )}
        </div>
      </section>

      {/* App Install (PWA) & GitHub Android APK Card */}
      <section className="led-box-slim rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14.5px] p-4 space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white flex items-center gap-1.5 text-3d">
              <Smartphone className="w-4 h-4 text-[#FACC15]" />
              <span>
                {tr(language, {
                  my: 'ဖုန်း App ထည့်သွင်းရန် & Android APK',
                  en: 'Phone App Install & Android APK',
                  blk: 'သော့ꩻဖုန်း App တွမ်ႏ Android APK',
                  shn: 'သႂ်ႇ App ၼႂ်းၾူၼ်း & Android APK',
                })}
              </span>
            </h2>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] leading-relaxed">
              {tr(language, {
                my: 'Chrome/Safari မှ တိုက်ရိုက် App အဖြစ် ထည့်သုံးနိုင်သလို GitHub Actions → "Build Android APK" မှလည်း APK ထုတ်ယူနိုင်ပါသည်။',
                en: 'Install directly as a standalone app from Chrome/Safari, or compile an APK via GitHub Actions → "Build Android APK".',
                blk: 'သော့ꩻသုံꩻတိုက်ရိုက် Chrome/Safari ကိုလꩻသလိုႏ ထုတ် Android APK တွမ်ႏ GitHub Actions → "Build Android APK" လဲ့လꩻသွူ။',
                shn: 'သႂ်ႇၸႂ်ႉလႆႈၵမ်းသိုဝ်ႈၼႂ်း Chrome/Safari ဢမ်ႇၼၼ် ႁဵတ်းဢွၵ်ႇ APK ၼႂ်း GitHub Actions → "Build Android APK" လႆႈၶႃႈ။',
              })}
            </p>
          </div>

          <PWAInstallButton
            language={language}
            variant="card"
            onToast={onToast}
            onInstalled={() =>
              onToast(
                tr(language, {
                  my: 'ဖုန်းထဲ App ထည့်သွင်းပြီးပါပြီ။',
                  en: 'App installed on your device.',
                  blk: 'သော့ꩻထွူလဲဉ်း App ဖုန်းကိုသွူ။',
                  shn: 'သႂ်ႇ App ၼႂ်းၾူၼ်းယဝ်ႉၶႃႈ။',
                })
              )
            }
          />

          <div className="pt-1 border-t border-black/8 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowServerUrl((v) => !v)}
              className="text-[11px] font-semibold text-[#0F5C4D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
            >
              {showServerUrl
                ? tr(language, {
                    my: 'AI Server URL ပိတ်ရန် ▲',
                    en: 'Hide AI Server URL ▲',
                    blk: 'ပေ့ꩻ AI Server URL ▲',
                    shn: 'သိူင်ႇ AI Server URL ▲',
                  })
                : tr(language, {
                    my: 'APK အတွက် AI Server URL ပြင်ရန် ▼',
                    en: 'Configure AI Server URL (for APK) ▼',
                    blk: 'ပြင် AI Server URL (APK အတွက်) ▼',
                    shn: 'မႄး AI Server URL (တႃႇ APK) ▼',
                  })}
            </button>

            {showServerUrl && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = apiUrlDraft.trim();
                  if (trimmed && !normalizeApiBaseUrl(trimmed)) {
                    onToast(
                      tr(language, {
                        my: 'https:// ဖြင့်စသော URL အမှန် ထည့်ပေးပါ။',
                        en: 'Please enter a valid https:// URL.',
                        blk: 'သော့ꩻဖေႏ URL အမဲဉ်ႏ https:// သွော့။',
                        shn: 'သႂ်ႇပၼ် URL https:// ဢၼ်မၢၼ်ႇမႅၼ်ႈၶႃႈ။',
                      })
                    );
                    return;
                  }
                  const saved = saveApiBaseOverride(trimmed);
                  setApiUrlDraft(saved || getBuildApiBase());
                  onToast(
                    tr(language, {
                      my: saved ? 'AI Server URL သိမ်းဆည်းပြီးပါပြီ။' : 'မူလ URL သို့ ပြန်ပြောင်းပြီးပါပြီ။',
                      en: saved ? 'AI Server URL saved.' : 'Reset to default URL.',
                      blk: saved ? 'သိမ်ꩻထွူ AI Server URL သွူ။' : 'ပြောင်ꩻချာမူလ URL သွူ။',
                      shn: saved ? 'သိမ်း AI Server URL ယဝ်ႉၶႃႈ။' : 'ၶိုၼ်းၸႂ်ႉ URL ငဝ်ႈတိုၼ်းယဝ်ႉၶႃႈ။',
                    })
                  );
                }}
                className="mt-2 space-y-2"
              >
                <input
                  type="url"
                  value={apiUrlDraft}
                  onChange={(e) => setApiUrlDraft(e.target.value)}
                  placeholder="https://your-app.run.app"
                  className="w-full h-9 px-3 rounded-lg border border-black/15 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#0B1613] text-xs font-mono text-[#121C1A] dark:text-[#ECF1EF]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 min-h-[34px] rounded-lg bg-[#0F5C4D] text-white text-[11px] font-bold cursor-pointer"
                  >
                    {tr(language, { my: 'သိမ်းမည်', en: 'Save URL', blk: 'သိမ်ꩻ', shn: 'သိမ်း' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveApiBaseOverride('');
                      setApiUrlDraft(getBuildApiBase());
                      onToast(
                        tr(language, {
                          my: 'မူလ URL သို့ ပြန်ပြောင်းပြီးပါပြီ။',
                          en: 'Reset to default.',
                          blk: 'ပြောင်ꩻချာမူလသွူ။',
                          shn: 'ၶိုၼ်းပဵၼ်ငဝ်ႈတိုၼ်းယဝ်ႉ။',
                        })
                      );
                    }}
                    className="min-h-[34px] px-3 rounded-lg border border-black/15 dark:border-white/15 text-[11px] font-semibold text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
                  >
                    {tr(language, { my: 'မူလ', en: 'Reset', blk: 'မူလ', shn: 'မူလ' })}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Backup & Reset */}
      <section className="led-box rounded-2xl">
        <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#121C1A] dark:text-white text-3d">
              {tr(language, {
                my: 'အရန်သိမ်းဖိုင် (.json)',
                en: 'Backup & Restore',
                blk: 'သိမ်ꩻဖိုင်အရံႏ (.json)',
                shn: 'ၵဵပ်းသိမ်းၾၢႆႇ (.json)',
              })}
            </h2>
            <p className="text-xs text-[#52605D] dark:text-[#9FB0AB] mt-0.5">
              {`${docs.length} file · ${formatBytes(usedBytes)}`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>
                {tr(language, {
                  my: 'အရန်ထုတ်',
                  en: 'Export JSON',
                  blk: 'ထုတ်အရံႏ',
                  shn: 'ဢဝ်ဢွၵ်ႇ',
                })}
              </span>
            </button>

            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  handleImportJson(f);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="min-h-[42px] px-3 rounded-xl border border-black/12 dark:border-white/15 bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>
                {tr(language, {
                  my: 'ပြန်ထည့်',
                  en: 'Import JSON',
                  blk: 'သော့ꩻချာ',
                  shn: 'သႂ်ႇၶိုၼ်း',
                })}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRestoreSamples}
            className="w-full min-h-[40px] px-3 rounded-xl border border-black/12 dark:border-white/15 text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {tr(language, {
                my: 'နမူနာဒေတာ ထည့်ကြည့်မည်',
                en: 'Load Sample Records',
                blk: 'သော့ꩻထွားနမူႏနာႏ',
                shn: 'သႂ်ႇတူၺ်းပိူင်ယၢင်ႇ',
              })}
            </span>
          </button>

          <div className="pt-3 border-t border-black/8 dark:border-white/10">
            {confirmWipe ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmWipe(false);
                  }}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
                >
                  {tr(language, {
                    my: 'အားလုံး အပြီးဖျက်မည်',
                    en: 'Yes, Delete All',
                    blk: 'ယားကုဲင်လို့မွေး',
                    shn: 'မွတ်ႇပႅတ်ႈတင်းမူတ်း',
                  })}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="min-h-[42px] px-4 rounded-xl bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer"
                >
                  {tr(language, { my: 'မဖျက်', en: 'Cancel', blk: 'မွေးတဝ်း', shn: 'ဢမ်ႇ' })}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="w-full min-h-[40px] rounded-xl border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {tr(language, {
                    my: 'အချက်အလက်အားလုံး ရှင်းလင်းမည်',
                    en: 'Clear All Vault Data',
                    blk: 'ဖျက်သျှင်ꩻဒေတာကားကအဝ်ႏ',
                    shn: 'မွတ်ႇပႅတ်ႈၶေႃႈမုၼ်းတင်းမူတ်း',
                  })}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>
      {/* About Us & Contact Us */}
      <AboutContactCards language={language} onToast={onToast} />
    </div>
  );
}
