import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  BadgeCheck,
  Check,
  Edit3,
  Eye,
  EyeOff,
  FileSearch,
  Home,
  IdCard,
  Info,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  StickyNote,
  Sun,
  Type as TypeIcon,
  Users,
  X,
} from 'lucide-react';
import type {
  BgPreset,
  HouseholdRecord,
  Language,
  NavTab,
  NrcRecord,
  PrivateNote,
  QuickShowPayload,
  VaultDocument,
  VaultSettings,
} from './types/vault';
import { auth } from './lib/firebase';
import {
  deleteDocumentMetaCloud,
  deleteHouseholdCloud,
  deleteNoteCloud,
  deleteNrcCloud,
  ensureUserAccount,
  loadCloudVault,
  saveDocumentMetaCloud,
  saveHouseholdCloud,
  saveNoteCloud,
  saveNrcCloud,
  saveUserSettingsCloud,
  setPrimaryNrcCloud,
} from './lib/firestoreVault';
import {
  clearAllBlobs,
  clearLocalPortraits,
  loadCachedUserVault,
  loadLocalPortraitMap,
  loadLocalSettings,
  persistCachedUserVault,
  persistLocalSettings,
  SAMPLE_HOUSEHOLD_RECORD,
  SAMPLE_NOTES,
  SAMPLE_NRC_RECORDS,
} from './lib/vaultStorage';
import { APP_ICON_URL, COPY, LANGUAGES, tr } from './lib/i18n';
import { BG_PRESETS, getBgPresetConfig } from './lib/themePresets';
import { LoginScreen } from './components/LoginScreen';
import { WalletHomeView } from './components/WalletHomeView';
import { NrcManagerView } from './components/NrcManagerView';
import { HouseholdView } from './components/HouseholdView';
import { NotesView } from './components/NotesView';
import { DocumentAnalyzerView } from './components/DocumentAnalyzerView';
import { SettingsView } from './components/SettingsView';
import { QuickShowModal } from './components/QuickShowModal';
import { PinLockScreen } from './components/PinLockScreen';
import { AboutContactModal } from './components/AboutContactSection';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';

function mergeLocalPortraits(nrcs: NrcRecord[]): NrcRecord[] {
  const map = loadLocalPortraitMap();
  return nrcs.map((n) => (map[n.id] ? { ...n, portraitUrl: map[n.id] } : n));
}

const LOCAL_MODE_KEY = 'sarywet_local_device_mode';
const LOCAL_VAULT_UID = 'local-device';

function readInitialLocalMode(): boolean {
  try {
    return localStorage.getItem(LOCAL_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [localMode, setLocalMode] = useState<boolean>(() => readInitialLocalMode());
  const [isSyncing, setIsSyncing] = useState(false);

  const [settings, setSettings] = useState<VaultSettings>(() => loadLocalSettings());
  const [nrcs, setNrcs] = useState<NrcRecord[]>([]);
  const [households, setHouseholds] = useState<HouseholdRecord[]>([]);
  const [notes, setNotes] = useState<PrivateNote[]>([]);
  const [docs, setDocs] = useState<VaultDocument[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [quickShow, setQuickShow] = useState<QuickShowPayload | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const language = settings.language;
  const bg = getBgPresetConfig(settings.bgPreset);

  // Sync Tailwind v4 class-based dark mode, LED toggle & 3D text mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language === 'en' ? 'en' : 'my';
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.ledEnabled) {
      root.classList.remove('led-off');
    } else {
      root.classList.add('led-off');
    }
    if (settings.text3dEnabled) {
      root.classList.add('text-3d-on');
    } else {
      root.classList.remove('text-3d-on');
    }
    persistLocalSettings(settings);
  }, [settings, language]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const syncFromCloud = useCallback(
    async (activeUser: User, showFeedback = false) => {
      setIsSyncing(true);
      try {
        const localNow = loadLocalSettings();
        const remoteSettings = await ensureUserAccount(activeUser, localNow);
        setSettings(remoteSettings);
        if (!showFeedback && remoteSettings.pinHash) {
          setIsLocked(true);
        }

        const cloud = await loadCloudVault(activeUser.uid);
        const withPortraits = mergeLocalPortraits(cloud.nrcs);
        setNrcs(withPortraits);
        setHouseholds(cloud.households);
        setNotes(cloud.notes);
        setDocs(cloud.docs);
        persistCachedUserVault(activeUser.uid, {
          nrcs: withPortraits,
          households: cloud.households,
          notes: cloud.notes,
          docs: cloud.docs,
        });
        if (showFeedback) {
          showToast(
            tr(remoteSettings.language, {
              my: 'Google Cloud နှင့် ချိတ်ဆက်ပြီးပါပြီ။',
              en: 'Synced with Google cloud.',
              blk: 'ချိတ်ဆက်ထွူလဲဉ်း Google Cloud သွူ။',
              shn: 'ၵပ်းသိုပ်ႇ Google Cloud ယဝ်ႉတူဝ်ႈၶႃႈ။',
            })
          );
        }
      } catch (err) {
        console.error('Cloud sync failed:', err);
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('quota exceeded')) {
          showToast(
            tr(language, {
              my: 'Firestore နေ့စဉ်ပမာဏပြည့်နေပါသည်။ နောက်တစ်နေ့တွင် ပြန်လည်အသုံးပြုနိုင်ပါသည်။',
              en: 'Firestore daily quota exceeded. Please try again tomorrow.',
              blk: 'Firestore တနီꩻပမာဏဗွေလဲဉ်းသွူ။ မွူးရဝ်ꩻမꩻ သုံꩻယင်းသွော့။',
              shn: 'ပမႃႇၼ Firestore တႃႇဝၼ်းၼႆႉ တဵမ်ယဝ်ႉၶႃႈ။ မိူဝ်ႈၽုၵ်ႈၸၢမ်းၶိုၼ်းၶႃႈ။',
            })
          );
        } else {
          showToast(
            tr(language, {
              my: 'အော့ဖ်လိုင်းဒေတာ ဖွင့်ထားပါသည်။ အင်တာနက်ရလျှင် ပြန်ချိတ်ဆက်ပါ။',
              en: 'Offline cache loaded. Cloud sync will retry.',
              blk: 'ဗွောင်ခါꩻ အော့ဖ်လိုင်းဒေတာသွူ။ အင်တာနက်လꩻမꩻ ချိတ်ဆက်ယင်းသွော့။',
              shn: 'ပိုတ်ႇဝႆႉၶေႃႈမုၼ်း ဢွပ်ႉလၢႆးၶႃႈ။ မီးဢိၼ်ႇထႃႇၼႅတ်ႉမႃး ၵပ်းသိုပ်ႇၶိုၼ်းၶႃႈ။',
            })
          );
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [language, showToast]
  );

  // Firebase Auth listener (supports both Google Cloud & on-device APK/Offline mode)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          localStorage.removeItem(LOCAL_MODE_KEY);
        } catch {
          // ignore
        }
        setLocalMode(false);
        const cached = loadCachedUserVault(nextUser.uid);
        if (cached) {
          setNrcs(mergeLocalPortraits(cached.nrcs));
          setHouseholds(cached.households);
          setNotes(cached.notes);
          setDocs(cached.docs);
        }
        void syncFromCloud(nextUser, false);
      } else if (readInitialLocalMode()) {
        setLocalMode(true);
        const localCached = loadCachedUserVault(LOCAL_VAULT_UID);
        if (localCached) {
          setNrcs(mergeLocalPortraits(localCached.nrcs));
          setHouseholds(localCached.households);
          setNotes(localCached.notes);
          setDocs(localCached.docs);
        }
        const localSettings = loadLocalSettings();
        if (localSettings.pinHash) {
          setIsLocked(true);
        }
      } else {
        setNrcs([]);
        setHouseholds([]);
        setNotes([]);
        setDocs([]);
        setIsLocked(false);
        setMenuOpen(false);
      }
    });
    return unsub;
  }, [syncFromCloud]);

  // Keep per-user (or on-device) local offline cache fresh whenever state updates
  useEffect(() => {
    const vaultKey = user ? user.uid : localMode ? LOCAL_VAULT_UID : null;
    if (!vaultKey) return;
    persistCachedUserVault(vaultKey, { nrcs, households, notes, docs });
  }, [user, localMode, nrcs, households, notes, docs]);

  const handleEnterDeviceMode = () => {
    try {
      localStorage.setItem(LOCAL_MODE_KEY, '1');
    } catch {
      // ignore
    }
    const localCached = loadCachedUserVault(LOCAL_VAULT_UID);
    if (localCached) {
      setNrcs(mergeLocalPortraits(localCached.nrcs));
      setHouseholds(localCached.households);
      setNotes(localCached.notes);
      setDocs(localCached.docs);
    } else {
      setNrcs([]);
      setHouseholds([]);
      setNotes([]);
      setDocs([]);
    }
    const localSettings = loadLocalSettings();
    if (localSettings.pinHash) {
      setIsLocked(true);
    }
    setLocalMode(true);
    showToast(
      tr(language, {
        my: 'ဖုန်းအတွင်း လုံခြုံစွာ ဝင်ရောက်ပြီးပါပြီ။ Settings တွင် PIN လော့ခ် ခတ်ထားနိုင်ပါသည်။',
        en: 'Opened private phone vault. You can set a PIN lock in Settings.',
        blk: 'နွို့ထွူလဲဉ်း ဖုန်းကိုသွူ။ သော့ꩻ PIN လော့ခ် Settings ကိုလꩻဒျာႏသွူ။',
        shn: 'ၶဝ်ႈၸႂ်ႉၼႂ်းၾူၼ်းယဝ်ႉၶႃႈ။ သႂ်ႇလွၵ်ႉ PIN ၼႂ်း Settings လႆႈၶႃႈ။',
      })
    );
  };

  const handleUpdateSettings = (next: VaultSettings) => {
    const prev = settings;
    setSettings(next);
    // Only hit Firestore when cloud-synced fields actually change (quota-efficient!)
    const cloudChanged =
      prev.language !== next.language ||
      prev.theme !== next.theme ||
      prev.privacyMasked !== next.privacyMasked ||
      prev.pinHash !== next.pinHash;
    if (user && cloudChanged) {
      void saveUserSettingsCloud(user.uid, next).catch((e) => {
        console.error('Failed saving settings:', e);
      });
    }
  };

  const toggleTheme = () => {
    handleUpdateSettings({
      ...settings,
      theme: settings.theme === 'dark' ? 'light' : 'dark',
    });
  };

  const handleChangeLanguage = (nextLang: Language) => {
    handleUpdateSettings({
      ...settings,
      language: nextLang,
    });
  };

  const handleChangeBgPreset = (preset: BgPreset) => {
    handleUpdateSettings({
      ...settings,
      bgPreset: preset,
    });
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    setIsLocked(false);
    try {
      localStorage.removeItem(LOCAL_MODE_KEY);
    } catch {
      // ignore
    }
    setLocalMode(false);
    if (user) {
      await signOut(auth).catch(() => {});
    }
    showToast(
      tr(language, {
        my: 'အကောင့်မှ ထွက်ပြီးပါပြီ။',
        en: 'Signed out.',
        blk: 'ထန်ႏထိုꩻလဲဉ်း အကောင့်သွူ။',
        shn: 'ဢွၵ်ႇဢၵွင်ႉယဝ်ႉၶႃႈ။',
      })
    );
  };

  // --- CRUD handlers syncing cleanly to Firestore ---
  const handleSaveNrc = (record: NrcRecord) => {
    let finalRecord = record;
    setNrcs((prev) => {
      const exists = prev.some((item) => item.id === record.id);
      if (exists) {
        return prev.map((item) => (item.id === record.id ? record : item));
      }
      if (prev.length === 0) finalRecord = { ...record, isPrimary: true };
      return [finalRecord, ...prev];
    });
    if (user) {
      void saveNrcCloud(user.uid, finalRecord).catch(() =>
        showToast(
          tr(language, {
            my: 'Cloud သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
            en: 'Cloud save failed.',
            blk: 'သိမ်ꩻခါꩻ Cloud အောင်ႏမျင်ႏတဝ်း။',
            shn: 'သိမ်းၼိူဝ် Cloud ဢမ်ႇဢွင်ႇမၢၼ်ၶႃႈ။',
          })
        )
      );
    }
  };

  const handleDeleteNrc = (id: string) => {
    let promoted: NrcRecord | null = null;
    setNrcs((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length > 0 && !remaining.some((item) => item.isPrimary)) {
        promoted = { ...remaining[0], isPrimary: true };
        remaining[0] = promoted;
      }
      return remaining;
    });
    if (user) {
      void deleteNrcCloud(user.uid, id).catch(() => {});
      if (promoted) void saveNrcCloud(user.uid, promoted).catch(() => {});
    }
  };

  const handleSetPrimaryNrc = (id: string) => {
    const ids = nrcs.map((n) => n.id);
    setNrcs((prev) => prev.map((item) => ({ ...item, isPrimary: item.id === id })));
    if (user) {
      void setPrimaryNrcCloud(user.uid, ids, id).catch(() => {});
    }
  };

  const handleSaveHousehold = (record: HouseholdRecord, previousMemberIds?: string[]) => {
    setHouseholds((prev) => {
      const exists = prev.some((item) => item.id === record.id);
      if (exists) return prev.map((item) => (item.id === record.id ? record : item));
      return [record, ...prev];
    });
    if (user) {
      void saveHouseholdCloud(user.uid, record, previousMemberIds).catch(() =>
        showToast(
          tr(language, {
            my: 'Cloud သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
            en: 'Cloud save failed.',
            blk: 'သိမ်ꩻခါꩻ Cloud အောင်ႏမျင်ႏတဝ်း။',
            shn: 'သိမ်းၼိူဝ် Cloud ဢမ်ႇဢွင်ႇမၢၼ်ၶႃႈ။',
          })
        )
      );
    }
  };

  const handleDeleteHousehold = (id: string) => {
    setHouseholds((prev) => prev.filter((item) => item.id !== id));
    if (user) {
      void deleteHouseholdCloud(user.uid, id).catch(() => {});
    }
  };

  const handleSaveNote = (note: PrivateNote) => {
    setNotes((prev) => {
      const exists = prev.some((item) => item.id === note.id);
      const next = exists
        ? prev.map((item) => (item.id === note.id ? note : item))
        : [note, ...prev];
      return [...next].sort(
        (a, b) =>
          (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
          b.updatedAt.localeCompare(a.updatedAt)
      );
    });
    if (user) {
      void saveNoteCloud(user.uid, note).catch(() =>
        showToast(
          tr(language, {
            my: 'Cloud သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
            en: 'Cloud save failed.',
            blk: 'သိမ်ꩻခါꩻ Cloud အောင်ႏမျင်ႏတဝ်း။',
            shn: 'သိမ်းၼိူဝ် Cloud ဢမ်ႇဢွင်ႇမၢၼ်ၶႃႈ။',
          })
        )
      );
    }
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((item) => item.id !== id));
    if (user) {
      void deleteNoteCloud(user.uid, id).catch(() => {});
    }
  };

  const handleTogglePinNote = (note: PrivateNote) => {
    handleSaveNote({
      ...note,
      pinned: !note.pinned,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddDoc = (docItem: VaultDocument) => {
    setDocs((prev) => [docItem, ...prev]);
    if (user) {
      void saveDocumentMetaCloud(user.uid, docItem).catch(() => {});
    }
  };

  const handleUpdateDoc = (docItem: VaultDocument) => {
    setDocs((prev) => prev.map((item) => (item.id === docItem.id ? docItem : item)));
    if (user) {
      void saveDocumentMetaCloud(user.uid, docItem).catch(() => {});
    }
  };

  const handleDeleteDoc = (id: string) => {
    setDocs((prev) => prev.filter((item) => item.id !== id));
    if (user) {
      void deleteDocumentMetaCloud(user.uid, id).catch(() => {});
    }
  };

  const handleLoadSamples = async () => {
    if (!user && !localMode) return;
    setIsSyncing(true);
    try {
      if (user) {
        for (const n of SAMPLE_NRC_RECORDS) {
          await saveNrcCloud(user.uid, n);
        }
        await saveHouseholdCloud(user.uid, SAMPLE_HOUSEHOLD_RECORD, []);
        for (const note of SAMPLE_NOTES) {
          await saveNoteCloud(user.uid, note);
        }
      }
      setNrcs((prev) => [
        ...prev.filter((x) => !x.isSample),
        ...SAMPLE_NRC_RECORDS,
      ]);
      setHouseholds((prev) => [
        ...prev.filter((x) => !x.isSample),
        SAMPLE_HOUSEHOLD_RECORD,
      ]);
      setNotes((prev) => {
        const nonSample = prev.filter((x) => !x.id.startsWith('sample-note-'));
        return [...SAMPLE_NOTES, ...nonSample];
      });
      showToast(
        tr(language, {
          my: 'နမူနာဒေတာများ ထည့်သွင်းပြီးပါပြီ။',
          en: 'Sample records loaded.',
          blk: 'သော့ꩻထွူလဲဉ်း နမူႏနာႏဒေတာဖုံႏသွူ။',
          shn: 'သႂ်ႇၶေႃႈမုၼ်းပိူင်ယၢင်ႇယဝ်ႉတူဝ်ႈၶႃႈ။',
        })
      );
    } catch {
      showToast(
        tr(language, {
          my: 'နမူနာထည့်ရာတွင် အမှားဖြစ်ပွားပါသည်။',
          en: 'Could not load samples.',
          blk: 'သော့ꩻနမူႏနာႏ အမာႏထွာ။',
          shn: 'သႂ်ႇပိူင်ယၢင်ႇ ဢမ်ႇလႆႈၶႃႈ။',
        })
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearSamples = async () => {
    const sampleNrcIds = nrcs.filter((n) => n.isSample).map((n) => n.id);
    const sampleHhIds = households.filter((h) => h.isSample).map((h) => h.id);
    setNrcs((prev) => prev.filter((n) => !n.isSample));
    setHouseholds((prev) => prev.filter((h) => !h.isSample));
    if (user) {
      await Promise.all([
        ...sampleNrcIds.map((id) => deleteNrcCloud(user.uid, id).catch(() => {})),
        ...sampleHhIds.map((id) => deleteHouseholdCloud(user.uid, id).catch(() => {})),
      ]);
    }
    showToast(
      tr(language, {
        my: 'နမူနာဒေတာများ ရှင်းလင်းပြီးပါပြီ။',
        en: 'Sample records cleared.',
        blk: 'ဖျက်သျှင်ꩻထွူလဲဉ်း နမူႏနာႏဒေတာသွူ။',
        shn: 'ၽဵဝ်ႈပႅတ်ႈၶေႃႈမုၼ်းပိူင်ယၢင်ႇယဝ်ႉၶႃႈ။',
      })
    );
  };

  const handleResetAll = async () => {
    const oldNrcs = [...nrcs];
    const oldHh = [...households];
    const oldNotes = [...notes];
    const oldDocs = [...docs];
    await clearAllBlobs().catch(() => {});
    clearLocalPortraits();
    setNrcs([]);
    setHouseholds([]);
    setNotes([]);
    setDocs([]);
    if (user) {
      await Promise.all([
        ...oldNrcs.map((x) => deleteNrcCloud(user.uid, x.id).catch(() => {})),
        ...oldHh.map((x) => deleteHouseholdCloud(user.uid, x.id).catch(() => {})),
        ...oldNotes.map((x) => deleteNoteCloud(user.uid, x.id).catch(() => {})),
        ...oldDocs.map((x) => deleteDocumentMetaCloud(user.uid, x.id).catch(() => {})),
      ]);
    }
    showToast(
      tr(language, {
        my: 'အချက်အလက်အားလုံး ရှင်းလင်းပြီးပါပြီ။',
        en: 'All vault data erased.',
        blk: 'ဖျက်သျှင်ꩻထွူလဲဉ်း အချက်အလက်ကားကအဝ်ႏသွူ။',
        shn: 'မွတ်ႇပႅတ်ႈၶေႃႈမုၼ်းတင်းမူတ်းယဝ်ႉၶႃႈ။',
      })
    );
  };

  const handleImportBackup = async (data: {
    nrcs: NrcRecord[];
    households: HouseholdRecord[];
    notes?: PrivateNote[];
  }) => {
    setNrcs(data.nrcs);
    setHouseholds(data.households);
    if (data.notes) setNotes(data.notes);
    if (user) {
      for (const n of data.nrcs) await saveNrcCloud(user.uid, n).catch(() => {});
      for (const h of data.households)
        await saveHouseholdCloud(user.uid, h, []).catch(() => {});
      if (data.notes) {
        for (const nt of data.notes) await saveNoteCloud(user.uid, nt).catch(() => {});
      }
    }
  };

  const navigateTo = (tab: NavTab) => {
    setActiveTab(tab);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth loading splash
  if (!authReady) {
    return (
      <div
        className={`min-h-dvh ${bg.outerLight} ${bg.outerDark} flex items-center justify-center`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="led-box-vivid w-14 h-14 rounded-2xl">
            <img
              src={APP_ICON_URL}
              alt={COPY.brand[language]}
              className="w-full h-full object-cover rounded-[13.5px]"
            />
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-[#0F5C4D] dark:text-[#4ADE80]" />
          <p className="text-xs font-bold text-[#121C1A] dark:text-[#ECF1EF] text-3d">
            {COPY.brand[language]}
          </p>
        </div>
      </div>
    );
  }

  // Login Gate (supports Google Cloud Sign-In AND instant Private Phone Vault for Android APK)
  if (!user && !localMode) {
    return (
      <LoginScreen
        language={language}
        theme={settings.theme}
        bgPreset={settings.bgPreset}
        onToggleTheme={toggleTheme}
        onChangeLanguage={handleChangeLanguage}
        onChangeBgPreset={handleChangeBgPreset}
        onEnterDeviceMode={handleEnterDeviceMode}
      />
    );
  }

  // Optional PIN lock overlay
  if (isLocked && settings.pinHash) {
    return (
      <PinLockScreen
        expectedHash={settings.pinHash}
        language={language}
        bgPreset={settings.bgPreset}
        onUnlock={() => setIsLocked(false)}
        onSignOut={handleSignOut}
      />
    );
  }

  const userName = user
    ? user.displayName || user.email?.split('@')[0] || 'User'
    : tr(language, {
        my: 'ကိုယ်ပိုင်ဖုန်းအိတ်',
        en: 'My Phone Vault',
        blk: 'နမ်းပဲင်ႏဖုန်းထုံ',
        shn: 'ထူင်ၾူၼ်းသုၼ်ႇတူဝ်',
      });
  const userEmail = user
    ? user.email || ''
    : tr(language, {
        my: 'Offline · ဖုန်းအတွင်းသိမ်းဆည်းမှု',
        en: 'Offline · Saved on this device',
        blk: 'Offline · သိမ်ꩻခါꩻဖုန်းကို',
        shn: 'Offline · သိမ်းဝႆႉၼႂ်းၾူၼ်း',
      });
  const userPhoto = user?.photoURL || null;
  const totalMembers = households.reduce((sum, h) => sum + h.members.length, 0);
  const topTitle =
    activeTab === 'home' ? COPY.brand[language] : COPY.nav[activeTab][language];

  const bottomTabs: Array<{
    id: NavTab;
    label: string;
    icon: typeof IdCard;
    dotColor: string;
  }> = [
    { id: 'nrc', label: COPY.navShort.nrc[language], icon: IdCard, dotColor: 'bg-[#22C55E]' },
    {
      id: 'household',
      label: COPY.navShort.household[language],
      icon: Users,
      dotColor: 'bg-[#FACC15]',
    },
    {
      id: 'notes',
      label: COPY.navShort.notes[language],
      icon: StickyNote,
      dotColor: 'bg-[#EF4444]',
    },
    {
      id: 'docs',
      label: COPY.navShort.docs[language],
      icon: FileSearch,
      dotColor: 'bg-[#3B82F6]',
    },
  ];

  const menuNavItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof Home;
    count?: number;
    accentColor: string;
  }> = [
    {
      id: 'home',
      label: COPY.nav.home[language],
      icon: Home,
      accentColor: 'text-[#16A34A] dark:text-[#4ADE80]',
    },
    {
      id: 'nrc',
      label: COPY.nav.nrc[language],
      icon: IdCard,
      count: nrcs.length,
      accentColor: 'text-[#22C55E] dark:text-[#4ADE80]',
    },
    {
      id: 'household',
      label: COPY.nav.household[language],
      icon: Users,
      count: households.length,
      accentColor: 'text-[#D97706] dark:text-[#FACC15]',
    },
    {
      id: 'notes',
      label: COPY.nav.notes[language],
      icon: StickyNote,
      count: notes.length,
      accentColor: 'text-[#DC2626] dark:text-[#F87171]',
    },
    {
      id: 'docs',
      label: COPY.nav.docs[language],
      icon: FileSearch,
      count: docs.length,
      accentColor: 'text-[#2563EB] dark:text-[#60A5FA]',
    },
    {
      id: 'settings',
      label: COPY.nav.settings[language],
      icon: Shield,
      accentColor: 'text-[#0F5C4D] dark:text-[#5EC4AD]',
    },
  ];

  return (
    <div
      className={`min-h-dvh w-full flex justify-center ${bg.outerLight} ${bg.outerDark} transition-colors duration-300`}
    >
      {/* Phone-first dedicated container (edge-to-edge on phone, crisp phone frame on desktop) */}
      <div
        className={`relative w-full max-w-[430px] min-h-dvh sm:min-h-[calc(100dvh-2rem)] sm:my-4 sm:rounded-[30px] ${bg.shellLight} ${bg.shellDark} text-[#121C1A] dark:text-[#ECF1EF] sm:border sm:border-black/10 dark:sm:border-white/10 flex flex-col overflow-x-clip sm:shadow-xl transition-colors duration-300`}
      >
        {/* Compact Phone Top App Bar (54px + LED accent line) */}
        <header
          className={`no-print sticky top-0 z-30 ${bg.headerLight} ${bg.headerDark} backdrop-blur-md pt-safe sm:rounded-t-[30px]`}
        >
          <div className="h-[54px] px-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingBio(false);
                setMenuOpen(true);
              }}
              className="min-h-[42px] min-w-[42px] rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-[#121C1A] dark:text-[#F1F5F3] flex items-center justify-center cursor-pointer shrink-0 relative"
              aria-label={tr(language, {
                my: 'မီနူးနှင့် ပရိုဖိုင်ဖွင့်ရန်',
                en: 'Open profile menu',
                blk: 'ဗွောင်မီနူးတွမ်ႏ ပရိုဖိုင်',
                shn: 'ပိုတ်ႇမီႇၼူး လႄႈ ပရူဝ်ႇၾၢႆႇ',
              })}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
            >
              <span className="led-box-slim w-7 h-7 rounded-lg shrink-0">
                <img
                  src={APP_ICON_URL}
                  alt={COPY.brand[language]}
                  className="w-full h-full object-cover rounded-[6.5px]"
                />
              </span>
              <span className="text-[15.5px] font-extrabold tracking-tight text-[#121C1A] dark:text-white truncate whitespace-nowrap text-3d">
                {topTitle}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[42px] min-w-[42px] rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-[#121C1A] dark:text-[#F1F5F3] flex items-center justify-center cursor-pointer shrink-0"
              aria-label={
                settings.theme === 'dark'
                  ? tr(language, { my: 'အလင်းပုံစံ', en: 'Light mode', blk: 'အလေ', shn: 'လႅင်း' })
                  : tr(language, { my: 'အမှောင်ပုံစံ', en: 'Dark mode', blk: 'အခေ့ꩻ', shn: 'လပ်း' })
              }
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-[19px] h-[19px] text-[#FACC15]" />
              ) : (
                <Moon className="w-[19px] h-[19px] text-[#1D4ED8]" />
              )}
            </button>
          </div>
          <div className="led-line-bar w-full" />
        </header>

        <OfflineBanner language={language} />

        {/* Scrollable Content Viewport */}
        <main className="flex-1 px-4 pt-4 pb-22">
          {activeTab === 'home' && (
            <WalletHomeView
              userDisplayName={userName}
              nrcs={nrcs}
              households={households}
              notes={notes}
              docs={docs}
              language={language}
              masked={settings.privacyMasked}
              onToggleMask={() =>
                handleUpdateSettings({
                  ...settings,
                  privacyMasked: !settings.privacyMasked,
                })
              }
              onLoadSamples={handleLoadSamples}
              onClearSamples={handleClearSamples}
              onNavigate={navigateTo}
              onQuickUploadFile={(file) => {
                setPendingFile(file);
                navigateTo('docs');
              }}
              onQuickShow={setQuickShow}
              onToast={showToast}
            />
          )}

          {activeTab === 'nrc' && (
            <NrcManagerView
              nrcs={nrcs}
              language={language}
              masked={settings.privacyMasked}
              onSaveNrc={handleSaveNrc}
              onDeleteNrc={handleDeleteNrc}
              onSetPrimary={handleSetPrimaryNrc}
              onQuickShow={setQuickShow}
              onToast={showToast}
            />
          )}

          {activeTab === 'household' && (
            <HouseholdView
              households={households}
              language={language}
              masked={settings.privacyMasked}
              onSaveHousehold={handleSaveHousehold}
              onDeleteHousehold={handleDeleteHousehold}
              onQuickShow={setQuickShow}
              onToast={showToast}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              notes={notes}
              language={language}
              onSaveNote={handleSaveNote}
              onDeleteNote={handleDeleteNote}
              onTogglePin={handleTogglePinNote}
              onToast={showToast}
            />
          )}

          {activeTab === 'docs' && (
            <DocumentAnalyzerView
              docs={docs}
              language={language}
              pendingFile={pendingFile}
              onConsumePendingFile={() => setPendingFile(null)}
              onAddDoc={handleAddDoc}
              onUpdateDoc={handleUpdateDoc}
              onDeleteDoc={handleDeleteDoc}
              onImportNrc={(rec) => {
                handleSaveNrc(rec);
                navigateTo('nrc');
                showToast(
                  tr(language, {
                    my: 'မှတ်ပုံတင်အိတ်ထဲ သိမ်းဆည်းပြီးပါပြီ။',
                    en: 'Saved to NRC Cards.',
                    blk: 'သိမ်ꩻခါꩻထွူ မတ်ပုံတင်ကိုလဲဉ်းသွူ။',
                    shn: 'သိမ်းဝႆႉၼႂ်းမၢႆၾၢင်ယဝ်ႉၶႃႈ။',
                  })
                );
              }}
              onImportHousehold={(hh) => {
                handleSaveHousehold(hh, []);
                navigateTo('household');
                showToast(
                  tr(language, {
                    my: 'အိမ်ထောင်စုဇယားထဲ သိမ်းဆည်းပြီးပါပြီ။',
                    en: 'Saved to Household List.',
                    blk: 'သိမ်ꩻခါꩻထွူ လမ်းသားစာႏရင်ꩻကိုလဲဉ်းသွူ။',
                    shn: 'သိမ်းဝႆႉၼႂ်းသဵၼ်ႈမၢႆႁူဝ်ႁိူၼ်းယဝ်ႉၶႃႈ။',
                  })
                );
              }}
              onQuickShow={setQuickShow}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              userEmail={userEmail}
              userName={userName}
              userPhoto={userPhoto}
              isCloudMode={Boolean(user)}
              nrcs={nrcs}
              households={households}
              notes={notes}
              docs={docs}
              settings={settings}
              isSyncing={isSyncing}
              onUpdateSettings={handleUpdateSettings}
              onSyncNow={() => {
                if (user) {
                  void syncFromCloud(user, true);
                } else {
                  handleSignOut();
                }
              }}
              onLockNow={() => setIsLocked(true)}
              onSignOut={handleSignOut}
              onImportBackup={handleImportBackup}
              onRestoreSamples={handleLoadSamples}
              onResetAll={handleResetAll}
              onToast={showToast}
            />
          )}
        </main>

        {/* Compact Phone Bottom Tab Bar (58px + safe area + LED top hairline) */}
        <nav
          aria-label="Bottom navigation"
          className={`no-print sticky bottom-0 z-30 ${bg.headerLight} ${bg.headerDark} backdrop-blur-md pb-safe sm:rounded-b-[30px]`}
        >
          <div className="led-line-bar w-full" />
          <div className="grid grid-cols-4 h-[58px]">
            {bottomTabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-all cursor-pointer ${
                    active
                      ? 'text-[#0F5C4D] dark:text-[#6EE7B7] font-bold'
                      : 'text-[#52605D] dark:text-[#8E9E9A]'
                  }`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.75} />
                  <span className="text-[10px] font-semibold leading-tight mt-1 truncate max-w-full text-3d">
                    {item.label}
                  </span>
                  {active && (
                    <span
                      className={`absolute bottom-1 w-4 h-0.5 rounded-full ${item.dotColor}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* ============================================================
            PROFILE-STYLE SLIDE-OVER MENU DRAWER (မီနူး + ပရိုဖိုင်)
            ============================================================ */}
        {menuOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-center bg-black/60 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          >
            <div className="w-full max-w-[430px] relative flex h-full">
              <aside
                className={`w-[316px] max-w-[88vw] h-full ${bg.shellLight} ${bg.shellDark} border-r border-black/10 dark:border-white/10 flex flex-col justify-between overflow-y-auto pb-safe shadow-2xl`}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={tr(language, {
                  my: 'ပရိုဖိုင်နှင့် မီနူး',
                  en: 'Profile & Menu',
                  blk: 'ပရိုဖိုင်တွမ်ႏ မီနူး',
                  shn: 'ပရူဝ်ႇၾၢႆႇ လႄႈ မီႇၼူး',
                })}
              >
                <div>
                  {/* Profile Cover Banner Card */}
                  <div className="relative">
                    <div
                      className={`h-24 bg-gradient-to-br ${bg.bannerGradient} px-3.5 pt-3 flex items-start justify-between`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white/95 text-3d-white">
                        <img
                          src={APP_ICON_URL}
                          alt=""
                          className="w-5 h-5 rounded-md object-cover"
                        />
                        <span>{COPY.brand[language]}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setMenuOpen(false)}
                        className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 text-white flex items-center justify-center cursor-pointer"
                        aria-label={tr(language, {
                          my: 'မီနူးပိတ်ရန်',
                          en: 'Close menu',
                          blk: 'ပေ့ꩻမီနူး',
                          shn: 'ဢိုတ်းမီႇၼူး',
                        })}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="led-line-bar w-full" />

                    {/* Centered Profile Identity overlapping cover */}
                    <div className="px-4 pb-4 -mt-11 text-center space-y-2">
                      <div className="relative inline-block">
                        <div className="led-ring w-[78px] h-[78px] mx-auto">
                          {userPhoto ? (
                            <img
                              src={userPhoto}
                              alt={userName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full rounded-full object-cover bg-white dark:bg-[#0D1412]"
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-[#0F5C4D] text-white text-2xl font-extrabold flex items-center justify-center text-3d-white">
                              {userName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <span
                          className="absolute bottom-0.5 right-0.5 w-6 h-6 rounded-full bg-[#22C55E] text-white border-2 border-white dark:border-[#0D1412] flex items-center justify-center shadow-sm"
                          title="Google Verified"
                        >
                          <BadgeCheck className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <h2 className="text-[16px] font-extrabold text-[#121C1A] dark:text-white truncate text-3d">
                          {userName}
                        </h2>
                        <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB] truncate font-mono">
                          {userEmail}
                        </p>
                      </div>

                      {/* Optional editable personal profile note/status */}
                      {editingBio ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleUpdateSettings({
                              ...settings,
                              profileNote: bioDraft.trim().slice(0, 80),
                            });
                            setEditingBio(false);
                          }}
                          className="flex items-center gap-1.5 pt-1"
                        >
                          <input
                            type="text"
                            maxLength={80}
                            autoFocus
                            value={bioDraft}
                            onChange={(e) => setBioDraft(e.target.value)}
                            placeholder={tr(language, {
                              my: 'ဥပမာ — တောင်ကြီးမြို့ / ကိုယ်ပိုင်အိတ်',
                              en: 'Add short status or city...',
                              blk: 'တဲမ်းမတ်တောင်ꩻအဒွေါင်ႏ...',
                              shn: 'တႅမ်ႈၶေႃႈမၢႆပွတ်း...',
                            })}
                            className="flex-1 h-8 px-2.5 rounded-lg border border-[#22C55E]/60 bg-white dark:bg-[#0D1614] text-xs text-[#121C1A] dark:text-white"
                          />
                          <button
                            type="submit"
                            className="h-8 w-8 rounded-lg bg-[#0F5C4D] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Save status"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setBioDraft(settings.profileNote || '');
                            setEditingBio(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#0F5C4D] dark:text-[#6EE7B7] hover:underline cursor-pointer max-w-full"
                        >
                          <span className="truncate">
                            {settings.profileNote ||
                              tr(language, {
                                my: 'ကိုယ်ရေးမှတ်ချက် ထည့်ရန်',
                                en: 'Add profile note',
                                blk: 'သော့ꩻနမ်းရေꩻမတ်ချက်',
                                shn: 'သႂ်ႇၶေႃႈမၢႆပရူဝ်ႇၾၢႆႇ',
                              })}
                          </span>
                          <Edit3 className="w-3 h-3 shrink-0 opacity-75" />
                        </button>
                      )}

                      {/* 4-Column Profile Vault Stats inside glowing LED frame */}
                      <div className="led-box-slim rounded-2xl mt-2.5">
                        <div
                          className={`grid grid-cols-4 divide-x divide-black/8 dark:divide-white/10 rounded-[14.5px] ${bg.cardLight} ${bg.cardDark} py-2`}
                        >
                          <button
                            type="button"
                            onClick={() => navigateTo('nrc')}
                            className="px-1 text-center cursor-pointer"
                          >
                            <p className="text-sm font-extrabold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80] text-3d-num">
                              {nrcs.length}
                            </p>
                            <p className="text-[9px] text-[#52605D] dark:text-[#9AA8A4] truncate">
                              {COPY.navShort.nrc[language]}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('household')}
                            className="px-1 text-center cursor-pointer"
                          >
                            <p className="text-sm font-extrabold font-mono tabular-nums text-[#D97706] dark:text-[#FACC15] text-3d-num">
                              {totalMembers}
                            </p>
                            <p className="text-[9px] text-[#52605D] dark:text-[#9AA8A4] truncate">
                              {COPY.navShort.household[language]}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('notes')}
                            className="px-1 text-center cursor-pointer"
                          >
                            <p className="text-sm font-extrabold font-mono tabular-nums text-[#DC2626] dark:text-[#F87171] text-3d-num">
                              {notes.length}
                            </p>
                            <p className="text-[9px] text-[#52605D] dark:text-[#9AA8A4] truncate">
                              {COPY.navShort.notes[language]}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('docs')}
                            className="px-1 text-center cursor-pointer"
                          >
                            <p className="text-sm font-extrabold font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA] text-3d-num">
                              {docs.length}
                            </p>
                            <p className="text-[9px] text-[#52605D] dark:text-[#9AA8A4] truncate">
                              {COPY.navShort.docs[language]}
                            </p>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Primary menu links */}
                  <nav className="px-3 pb-2 space-y-1">
                    {menuNavItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <div
                          key={item.id}
                          className={active ? 'led-box-slim rounded-xl' : ''}
                        >
                          <button
                            type="button"
                            onClick={() => navigateTo(item.id)}
                            className={`w-full min-h-[42px] px-3 rounded-[10.5px] flex items-center justify-between gap-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-white dark:bg-[#11231E] text-[#121C1A] dark:text-white'
                                : 'text-[#121C1A] dark:text-[#DCE4E1] hover:bg-black/5 dark:hover:bg-white/6'
                            }`}
                          >
                            <span className="inline-flex items-center gap-3 min-w-0">
                              <Icon className={`w-[18px] h-[18px] shrink-0 ${item.accentColor}`} />
                              <span className="truncate text-3d">{item.label}</span>
                            </span>
                            {typeof item.count === 'number' && (
                              <span className="text-xs font-mono tabular-nums text-[#73827F]">
                                {item.count}
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </nav>

                  {/* Quick Background Color Swatches */}
                  <div className="mx-3 my-2 pt-3 border-t border-black/8 dark:border-white/10 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-semibold text-[#52605D] dark:text-[#9AA8A4] inline-flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5" />
                        <span>
                          {tr(language, {
                            my: 'နောက်ခံအရောင်',
                            en: 'Background',
                            blk: 'အရောင်ႏခင်ႏလမ်း',
                            shn: 'သီပိုၼ်ႉလင်',
                          })}
                        </span>
                      </span>
                      <span className="text-[10.5px] font-medium text-[#0F5C4D] dark:text-[#6EE7B7]">
                        {bg.labels[language]}
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1.5 px-1">
                      {BG_PRESETS.map((preset) => {
                        const selected = preset.id === settings.bgPreset;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleChangeBgPreset(preset.id)}
                            title={preset.labels[language]}
                            className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                              selected
                                ? 'scale-110 ring-2 ring-offset-1 ring-[#121C1A] dark:ring-white dark:ring-offset-[#0D1614]'
                                : 'opacity-80 hover:scale-105'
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

                  {/* Quick 4-Language Picker */}
                  <div className="mx-3 my-2 pt-3 border-t border-black/8 dark:border-white/10 space-y-2">
                    <p className="px-1 text-[11px] font-semibold text-[#52605D] dark:text-[#9AA8A4]">
                      {tr(language, {
                        my: 'ဘာသာစကား (၄ မျိုး)',
                        en: 'Language (4)',
                        blk: 'ဘာႏသာႏငဝ်းငွါ (၄)',
                        shn: 'ၽႃႇသႃႇၵႂၢမ်း (4)',
                      })}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {LANGUAGES.map((item) => {
                        const active = language === item.code;
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => handleChangeLanguage(item.code)}
                            className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer truncate ${
                              active
                                ? 'bg-[#0F5C4D] text-white border-[#0F5C4D]'
                                : 'bg-white/75 dark:bg-white/5 border-black/10 dark:border-white/10 text-[#121C1A] dark:text-[#DCE4E1]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Visual & Privacy Toggles */}
                  <div className="mx-3 my-2 pt-2.5 border-t border-black/8 dark:border-white/10 space-y-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSettings({
                          ...settings,
                          ledEnabled: !settings.ledEnabled,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center justify-between text-xs font-medium cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>
                          {tr(language, {
                            my: 'LED မီးဘောင် (၄ ရောင်)',
                            en: 'LED 4-Color Glow',
                            blk: 'LED မေႏဘောင် (၄ ရောင်ႏ)',
                            shn: 'ၾႆး LED (4 သီ)',
                          })}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          settings.ledEnabled
                            ? 'text-[#16A34A] dark:text-[#4ADE80]'
                            : 'text-[#73827F]'
                        }`}
                      >
                        {settings.ledEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSettings({
                          ...settings,
                          text3dEnabled: !settings.text3dEnabled,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center justify-between text-xs font-medium cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <TypeIcon className="w-3.5 h-3.5 text-[#3B82F6]" />
                        <span>
                          {tr(language, {
                            my: '3D စာလုံးပုံစံ',
                            en: '3D Text Style',
                            blk: '3D လိတ်ဖြုံႏပုံႏစံႏ',
                            shn: 'တူဝ်လိၵ်ႈ 3D',
                          })}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          settings.text3dEnabled
                            ? 'text-[#2563EB] dark:text-[#60A5FA]'
                            : 'text-[#73827F]'
                        }`}
                      >
                        {settings.text3dEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSettings({
                          ...settings,
                          privacyMasked: !settings.privacyMasked,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center justify-between text-xs font-medium cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        {settings.privacyMasked ? (
                          <Eye className="w-3.5 h-3.5 text-[#FACC15]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-[#73827F]" />
                        )}
                        <span>
                          {tr(language, {
                            my: 'နံပါတ်ဖုံးကွယ်',
                            en: 'Mask Numbers',
                            blk: 'အွဉ်ႏဗဉ်ႏဂဏန်ꩻ',
                            shn: 'သိူင်ႇမၢႆလိၵ်ႈ',
                          })}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#73827F]">
                        {settings.privacyMasked ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    {user && (
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={() => {
                          void syncFromCloud(user, true);
                          setMenuOpen(false);
                        }}
                        className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center gap-2 text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#52605D] dark:text-[#9AA8A4] ${
                            isSyncing ? 'animate-spin' : ''
                          }`}
                        />
                        <span>
                          {tr(language, {
                            my: 'Cloud မှ ပြန်ဆွဲရန်',
                            en: 'Sync Cloud Now',
                            blk: 'ထွို့ꩻယင်း Cloud ဒေတာ',
                            shn: 'ၸၼ်ၶေႃႈမုၼ်း Cloud ၶိုၼ်း',
                          })}
                        </span>
                      </button>
                    )}
                    <PWAInstallButton
                      language={language}
                      variant="menu"
                      onToast={showToast}
                      onInstalled={() => {
                        setMenuOpen(false);
                        showToast(
                          tr(language, {
                            my: 'ဖုန်းထဲ App ထည့်သွင်းပြီးပါပြီ။',
                            en: 'App installed on your device.',
                            blk: 'သော့ꩻထွူလဲဉ်း App ဖုန်းကိုသွူ။',
                            shn: 'သႂ်ႇ App ၼႂ်းၾူၼ်းယဝ်ႉၶႃႈ။',
                          })
                        );
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setAboutOpen(true);
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 flex items-center gap-2 text-xs font-medium cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5 text-[#22C55E]" />
                      <span>
                        {tr(language, {
                          my: 'About Us · ဆက်သွယ်ရန်',
                          en: 'About Us · Contact Us',
                          blk: 'About Us · ဆွယ်ꩻသွယ်ႏရန်ႏ',
                          shn: 'About Us · ၵပ်းသိုပ်ႇ',
                        })}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Drawer bottom lock & sign out */}
                <div className="p-3 border-t border-black/8 dark:border-white/10 space-y-1">
                  {settings.pinHash && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsLocked(true);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/6 flex items-center gap-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-[#D97706] dark:text-[#FACC15]" />
                      <span>
                        {tr(language, {
                          my: 'PIN ဖြင့် လော့ခ်ချရန်',
                          en: 'Lock with PIN',
                          blk: 'ပေ့ꩻခါꩻတွမ်ႏ PIN',
                          shn: 'လွၵ်ႉဝႆႉတင်း PIN',
                        })}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full min-h-[40px] px-3 rounded-xl hover:bg-red-500/10 flex items-center gap-2.5 text-xs font-semibold text-[#DC2626] dark:text-red-400 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>
                      {tr(language, {
                        my: 'Google အကောင့်ထွက်ရန်',
                        en: 'Sign Out',
                        blk: 'ထန်ႏ Google အကောင့်',
                        shn: 'ဢွၵ်ႇ Google ဢၵွင်ႉ',
                      })}
                    </span>
                  </button>

                  <p className="pt-1 text-center text-[10px] text-[#73827F] dark:text-[#8E9E9A]">
                    {tr(language, {
                      my: 'ရေးသားဖန်တီးသူ — ခွန်အေးထွန်း',
                      en: 'Created by Khun Aye Htun (ခွန်အေးထွန်း)',
                      blk: 'တဲမ်းဖန်ဆင်ꩻသား — ခွန်အေးထွန်း',
                      shn: 'ၽူႈတႅမ်ႈသၢင်ႈ — ခွန်အေးထွန်း',
                    })}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* Quick Show Modal */}
        <QuickShowModal
          payload={quickShow}
          language={language}
          onClose={() => setQuickShow(null)}
          onToast={showToast}
        />

        {/* About Us & Contact Us Modal */}
        <AboutContactModal
          open={aboutOpen}
          language={language}
          onClose={() => setAboutOpen(false)}
          onToast={showToast}
        />

        {/* Toast with subtle LED edge */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-20 left-1/2 -translate-x-1/2 z-50 led-box-slim rounded-xl max-w-[360px]"
          >
            <div className="px-4 py-2.5 rounded-[10.5px] bg-[#0B1714] dark:bg-[#F1F5F3] text-white dark:text-[#121C1A] text-xs font-semibold text-center">
              {toast}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
