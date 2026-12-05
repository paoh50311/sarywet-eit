import type { DocumentAnalysis, Language, QaMessage } from '../types/vault';

export interface ApiErrorPayload {
  code?: string;
  error?: string;
  errorMy?: string;
}

export class DocumentApiError extends Error {
  code: string;
  messageMy: string;
  status: number;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.error || 'Document request failed');
    this.status = status;
    this.code = payload.code || 'API_ERROR';
    this.messageMy =
      payload.errorMy || 'စာရွက်စာတမ်း ခွဲခြမ်းစိတ်ဖြာရာတွင် အမှားအယွင်းဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားပေးပါ။';
  }
}

const API_OVERRIDE_KEY = 'sarywet_api_base_url';
const BUILD_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').toString().trim().replace(/\/+$/, '');

export function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && parsed.hostname === 'localhost')) {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    }
    return '';
  } catch {
    return '';
  }
}

export function getConfiguredApiBase(): string {
  try {
    const saved = localStorage.getItem(API_OVERRIDE_KEY) || '';
    const validSaved = normalizeApiBaseUrl(saved);
    if (validSaved) return validSaved;
  } catch {
    // Ignore storage errors
  }
  return normalizeApiBaseUrl(BUILD_API_BASE);
}

export function saveApiBaseOverride(url: string): string {
  const cleaned = normalizeApiBaseUrl(url);
  try {
    if (cleaned) {
      localStorage.setItem(API_OVERRIDE_KEY, cleaned);
    } else {
      localStorage.removeItem(API_OVERRIDE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return cleaned;
}

export function getBuildApiBase(): string {
  return normalizeApiBaseUrl(BUILD_API_BASE);
}

async function fetchApi(path: string, formData: FormData): Promise<Response> {
  const base = getConfiguredApiBase();
  try {
    return await fetch(`${base}${path}`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new DocumentApiError(0, {
      code: 'NETWORK_ERROR',
      error: 'Could not reach the AI analysis server. Check your internet connection or server URL in Settings.',
      errorMy: 'AI ဆာဗာသို့ ချိတ်ဆက်မရပါ။ အင်တာနက်လိုင်း သို့မဟုတ် Settings ထဲရှိ AI Server URL ကို စစ်ဆေးပေးပါ။',
    });
  }
}

export async function analyzeDocumentFile(
  file: Blob,
  fileName: string,
  mimeType: string,
  options: { language: Language; hint?: 'nrc' | 'household' | 'general' }
): Promise<DocumentAnalysis> {
  const formData = new FormData();
  const typedFile = file instanceof File ? file : new File([file], fileName, { type: mimeType });
  formData.append('file', typedFile, fileName);
  formData.append('language', options.language);
  formData.append('hint', options.hint || 'general');

  const response = await fetchApi('/api/documents/analyze', formData);

  const data = (await response.json().catch(() => ({}))) as {
    analysis?: DocumentAnalysis;
  } & ApiErrorPayload;

  if (!response.ok || !data.analysis) {
    throw new DocumentApiError(response.status, data);
  }

  return data.analysis;
}

export async function askDocumentQuestion(
  file: Blob,
  fileName: string,
  mimeType: string,
  question: string,
  history: QaMessage[],
  language: Language
): Promise<string> {
  const formData = new FormData();
  const typedFile = file instanceof File ? file : new File([file], fileName, { type: mimeType });
  formData.append('file', typedFile, fileName);
  formData.append('question', question);
  formData.append('language', language);
  formData.append(
    'history',
    JSON.stringify(history.slice(-8).map((m) => ({ role: m.role, text: m.text })))
  );

  const response = await fetchApi('/api/documents/ask', formData);

  const data = (await response.json().catch(() => ({}))) as {
    answer?: string;
  } & ApiErrorPayload;

  if (!response.ok || typeof data.answer !== 'string') {
    throw new DocumentApiError(response.status, data);
  }

  return data.answer;
}

export const SUPPORTED_FILE_ACCEPT =
  '.pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png,image/webp';

export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.pptx', '.jpg', '.jpeg', '.png', '.webp'];

export function isSupportedFile(file: File): boolean {
  const lower = (file.name || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function inferMimeType(file: File): string {
  if (file.type && file.type !== 'application/octet-stream') return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx'))
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xlsx'))
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.pptx'))
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}
