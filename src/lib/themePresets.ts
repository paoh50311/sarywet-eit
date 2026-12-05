import type { BgPreset, Language } from '../types/vault';

export interface BgPresetConfig {
  id: BgPreset;
  swatch: string;
  swatchDark: string;
  accent: string;
  labels: Record<Language, string>;
  outerLight: string;
  outerDark: string;
  shellLight: string;
  shellDark: string;
  bannerGradient: string;
  headerLight: string;
  headerDark: string;
  cardLight: string;
  cardDark: string;
}

export const BG_PRESETS: BgPresetConfig[] = [
  {
    id: 'jade',
    swatch: '#10B981',
    swatchDark: '#064E3B',
    accent: '#0F5C4D',
    labels: {
      my: 'ကျောက်စိမ်း',
      en: 'Jade',
      blk: 'လုံးခေဝ်',
      shn: 'သႅင်ၶဵဝ်',
    },
    outerLight: 'bg-gradient-to-br from-[#D8ECE5] via-[#E5F2ED] to-[#CCE3DB]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#040A08] dark:via-[#071410] dark:to-[#040B09]',
    shellLight: 'bg-gradient-to-b from-[#F2FAF7] via-[#F6FBF9] to-[#EBF5F1]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#091512] dark:via-[#0B1915] dark:to-[#07110E]',
    bannerGradient: 'from-[#064E3B] via-[#0F5C4D] to-[#0E7490]',
    headerLight: 'bg-[#F4FBF8]/92',
    headerDark: 'dark:bg-[#0B1915]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#10221D]/95',
  },
  {
    id: 'ocean',
    swatch: '#3B82F6',
    swatchDark: '#1E3A8A',
    accent: '#1D4ED8',
    labels: {
      my: 'သမုဒ္ဒရာပြာ',
      en: 'Ocean',
      blk: 'အသွမ်ႏ',
      shn: 'သီသွမ်ႇ',
    },
    outerLight: 'bg-gradient-to-br from-[#D8E7FA] via-[#E8F1FD] to-[#C9DDF8]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#040812] dark:via-[#081226] dark:to-[#040914]',
    shellLight: 'bg-gradient-to-b from-[#EFF6FF] via-[#F5F9FF] to-[#E5F0FE]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#081224] dark:via-[#0B172E] dark:to-[#060E1D]',
    bannerGradient: 'from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7]',
    headerLight: 'bg-[#F2F7FF]/92',
    headerDark: 'dark:bg-[#0B172E]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#0F1F3D]/95',
  },
  {
    id: 'royal',
    swatch: '#8B5CF6',
    swatchDark: '#4C1D95',
    accent: '#6D28D9',
    labels: {
      my: 'ခရမ်းရောင်',
      en: 'Royal',
      blk: 'ခရမ်ꩻ',
      shn: 'သီၵမ်ႇ',
    },
    outerLight: 'bg-gradient-to-br from-[#E6DDFB] via-[#F0EBFD] to-[#DAD0F7]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#090514] dark:via-[#120A26] dark:to-[#090514]',
    shellLight: 'bg-gradient-to-b from-[#F5F2FF] via-[#F9F7FF] to-[#EDE7FE]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#100A21] dark:via-[#160F2D] dark:to-[#0C071A]',
    bannerGradient: 'from-[#4C1D95] via-[#6D28D9] to-[#2563EB]',
    headerLight: 'bg-[#F7F4FF]/92',
    headerDark: 'dark:bg-[#150E2A]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#1C1438]/95',
  },
  {
    id: 'ruby',
    swatch: '#EF4444',
    swatchDark: '#7F1D1D',
    accent: '#B91C1C',
    labels: {
      my: 'ပတ္တမြားနီ',
      en: 'Ruby',
      blk: 'အတနျာႏ',
      shn: 'သႅင်လႅင်',
    },
    outerLight: 'bg-gradient-to-br from-[#FADCD9] via-[#FCEBE9] to-[#F6CFCB]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#120506] dark:via-[#21090B] dark:to-[#110406]',
    shellLight: 'bg-gradient-to-b from-[#FFF4F3] via-[#FFF8F7] to-[#FDE8E6]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#1A080A] dark:via-[#220B0E] dark:to-[#130507]',
    bannerGradient: 'from-[#7F1D1D] via-[#B91C1C] to-[#D97706]',
    headerLight: 'bg-[#FFF5F4]/92',
    headerDark: 'dark:bg-[#210A0D]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#2B1014]/95',
  },
  {
    id: 'amber',
    swatch: '#F59E0B',
    swatchDark: '#78350F',
    accent: '#B45309',
    labels: {
      my: 'ရွှေဝါရောင်',
      en: 'Golden',
      blk: 'အတသီႏ',
      shn: 'သီၶမ်း',
    },
    outerLight: 'bg-gradient-to-br from-[#FAEBCD] via-[#FDF4E1] to-[#F5DFB5]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#120C03] dark:via-[#1F1506] dark:to-[#100A02]',
    shellLight: 'bg-gradient-to-b from-[#FFFBEB] via-[#FFFDF4] to-[#FEF3C7]/65',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#181105] dark:via-[#211707] dark:to-[#120C03]',
    bannerGradient: 'from-[#78350F] via-[#B45309] to-[#0F5C4D]',
    headerLight: 'bg-[#FFFDF2]/92',
    headerDark: 'dark:bg-[#1F1606]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#291D09]/95',
  },
  {
    id: 'forest',
    swatch: '#22C55E',
    swatchDark: '#14532D',
    accent: '#15803D',
    labels: {
      my: 'မြစိမ်းရောင်',
      en: 'Emerald',
      blk: 'အချို',
      shn: 'သီၶဵဝ်မႆႉ',
    },
    outerLight: 'bg-gradient-to-br from-[#D4F3DF] via-[#E6F9EC] to-[#C3EBD2]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#030D06] dark:via-[#071A0D] dark:to-[#030B05]',
    shellLight: 'bg-gradient-to-b from-[#F0FDF4] via-[#F6FEF9] to-[#E2FBE9]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#07170C] dark:via-[#0A1F11] dark:to-[#051109]',
    bannerGradient: 'from-[#14532D] via-[#15803D] to-[#0D9488]',
    headerLight: 'bg-[#F3FEF6]/92',
    headerDark: 'dark:bg-[#0A1E10]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#0F2A18]/95',
  },
  {
    id: 'rose',
    swatch: '#EC4899',
    swatchDark: '#831843',
    accent: '#BE185D',
    labels: {
      my: 'ပန်းဆီရောင်',
      en: 'Rose',
      blk: 'ပန်းရောင်ႏ',
      shn: 'သီမွၵ်ႇၵုလၢပ်ႇ',
    },
    outerLight: 'bg-gradient-to-br from-[#F9D8E9] via-[#FDEBF4] to-[#F5C6DE]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#12040B] dark:via-[#210815] dark:to-[#10040A]',
    shellLight: 'bg-gradient-to-b from-[#FDF2F8] via-[#FFF7FB] to-[#FCE7F3]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#1A0711] dark:via-[#230A17] dark:to-[#13050C]',
    bannerGradient: 'from-[#831843] via-[#BE185D] to-[#7C3AED]',
    headerLight: 'bg-[#FEF4FA]/92',
    headerDark: 'dark:bg-[#220916]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#2B0E1D]/95',
  },
  {
    id: 'midnight',
    swatch: '#334155',
    swatchDark: '#020617',
    accent: '#0F172A',
    labels: {
      my: 'ညနက်ပြာ',
      en: 'Midnight',
      blk: 'အဖြေင်းသွမ်ႏ',
      shn: 'သီလမ်ၵၢင်ၶိုၼ်း',
    },
    outerLight: 'bg-gradient-to-br from-[#D8DFE8] via-[#E6EBF2] to-[#C8D2DF]',
    outerDark: 'dark:bg-gradient-to-br dark:from-[#02040A] dark:via-[#060B14] dark:to-[#010308]',
    shellLight: 'bg-gradient-to-b from-[#F1F5F9] via-[#F8FAFC] to-[#E2E8F0]',
    shellDark: 'dark:bg-gradient-to-b dark:from-[#070B14] dark:via-[#0A101D] dark:to-[#04070D]',
    bannerGradient: 'from-[#0F172A] via-[#1E293B] to-[#0F5C4D]',
    headerLight: 'bg-[#F4F7FB]/92',
    headerDark: 'dark:bg-[#0A101D]/92',
    cardLight: 'bg-white/95',
    cardDark: 'dark:bg-[#111A2B]/95',
  },
];

export const VALID_BG_PRESETS = new Set<BgPreset>(BG_PRESETS.map((p) => p.id));

export function getBgPresetConfig(id: BgPreset | undefined): BgPresetConfig {
  return BG_PRESETS.find((p) => p.id === id) ?? BG_PRESETS[0];
}
