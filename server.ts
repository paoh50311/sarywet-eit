import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const INLINE_LIMIT_BYTES = 12 * 1024 * 1024; // 12 MB via inlineData; larger via Files API
const MAX_UPLOAD_BYTES = 40 * 1024 * 1024; // 40 MB max upload

const ALLOWED_MIME_TYPES = new Set<string>([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const EXTENSION_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function resolveMimeType(file: Express.Multer.File): string | null {
  const incoming = (file.mimetype || '').toLowerCase().trim();
  if (ALLOWED_MIME_TYPES.has(incoming)) {
    return incoming;
  }
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext && EXTENSION_TO_MIME[ext]) {
    return EXTENSION_TO_MIME[ext];
  }
  return null;
}

let cachedClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY_MISSING');
    (err as Error & { status?: number }).status = 500;
    throw err;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const retryable = status === 500 || status === 503 || status === 504;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastError;
}

interface PreparedFilePart {
  part:
    | { inlineData: { mimeType: string; data: string } }
    | { fileData: { fileUri: string; mimeType: string } };
  cleanup: () => Promise<void>;
  transport: 'inlineData' | 'filesApi';
}

async function prepareFilePart(
  ai: GoogleGenAI,
  file: Express.Multer.File,
  mimeType: string
): Promise<PreparedFilePart> {
  if (file.size <= INLINE_LIMIT_BYTES) {
    return {
      part: {
        inlineData: {
          mimeType,
          data: file.buffer.toString('base64'),
        },
      },
      cleanup: async () => {},
      transport: 'inlineData',
    };
  }

  const blob = new Blob([new Uint8Array(file.buffer)], { type: mimeType });
  const uploaded = await ai.files.upload({
    file: blob,
    config: {
      mimeType,
      displayName: file.originalname || 'uploaded-document',
    },
  });

  let activeFile = uploaded;
  const maxPollAttempts = 15;
  for (let i = 0; i < maxPollAttempts; i++) {
    if (activeFile.state !== 'PROCESSING') break;
    await new Promise((r) => setTimeout(r, 1200));
    if (activeFile.name) {
      activeFile = await ai.files.get({ name: activeFile.name });
    }
  }

  if (activeFile.state === 'FAILED' || !activeFile.uri) {
    if (activeFile.name) {
      await ai.files.delete({ name: activeFile.name }).catch(() => {});
    }
    throw new Error('FILE_PROCESSING_FAILED');
  }

  const uploadedName = activeFile.name;
  return {
    part: {
      fileData: {
        fileUri: activeFile.uri,
        mimeType: activeFile.mimeType || mimeType,
      },
    },
    cleanup: async () => {
      if (uploadedName) {
        await ai.files.delete({ name: uploadedName }).catch(() => {});
      }
    },
    transport: 'filesApi',
  };
}

function formatApiError(err: unknown): { status: number; error: string; errorMy: string; code: string } {
  const message = err instanceof Error ? err.message : String(err);
  const rawStatus =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : 500;

  if (message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      code: 'API_KEY_MISSING',
      error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      errorMy: 'AI ခွဲခြမ်းစိတ်ဖြာမှုအတွက် API Key မရှိသေးပါ။ Settings > Secrets တွင် စစ်ဆေးပေးပါ။',
    };
  }

  if (rawStatus === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      error: 'API key was rejected. Please verify your Gemini API key in Settings > Secrets.',
      errorMy: 'API Key ခွင့်ပြုချက်မရပါ။ Settings > Secrets တွင် API Key ကို ပြန်လည်စစ်ဆေးပေးပါ။',
    };
  }

  if (rawStatus === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      error: 'Quota limit reached. Please wait a moment and try again, or upgrade your key in Settings > Secrets.',
      errorMy: 'အသုံးပြုခွင့် ပမာဏပြည့်နေပါသည်။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားကြည့်ပါ။',
    };
  }

  if (rawStatus === 404 || message.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      error: 'Requested document analysis model is currently unavailable.',
      errorMy: 'စာရွက်စာတမ်းခွဲခြမ်းစိတ်ဖြာသည့် မော်ဒယ်ကို ချိတ်ဆက်မရပါ။',
    };
  }

  if (message === 'FILE_PROCESSING_FAILED') {
    return {
      status: 422,
      code: 'FILE_PROCESSING_FAILED',
      error: 'Could not read the uploaded file. Please try a clearer copy or another file.',
      errorMy: 'ဖိုင်ကို ဖတ်ရှုမရပါ။ ပိုမိုကြည်လင်သော ဖိုင်ဖြင့် ထပ်မံတင်ကြည့်ပါ။',
    };
  }

  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    code: 'ANALYSIS_ERROR',
    error: message || 'Unable to analyze this document right now.',
    errorMy: 'စာရွက်စာတမ်းကို ခွဲခြမ်းစိတ်ဖြာရာတွင် အမှားအယွင်းဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားပေးပါ။',
  };
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Short, natural document title (e.g. "ဦးကျော်မင်းထွန်း မှတ်ပုံတင်" or "မရမ်းကုန်း အိမ်ထောင်စုစာရင်း").',
    },
    category: {
      type: Type.STRING,
      description: 'One of: nrc, household, passport, license, certificate, other.',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise 2 to 4 sentence summary of the document contents grounded strictly in the file.',
    },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 7 concise key takeaways, dates, IDs, or obligations found in the file.',
    },
    extractedFields: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ['label', 'value'],
      },
      description: 'Structured key-value fields explicitly found in the document.',
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Optional notes about blurry/unreadable sections, missing back side, or upcoming expiry dates. Empty array if none.',
    },
    suggestedQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 useful short follow-up questions a user might ask about this exact document.',
    },
    nrcDraft: {
      type: Type.OBJECT,
      nullable: true,
      description: 'Populate ONLY if the file contains a Myanmar NRC card (နိုင်ငံသားစိစစ်ရေးကတ်ပြား / ဧည့် / ပြု). Otherwise null.',
      properties: {
        fullName: { type: Type.STRING },
        nrcNumber: { type: Type.STRING },
        fatherName: { type: Type.STRING },
        dateOfBirth: { type: Type.STRING },
        race: { type: Type.STRING },
        religion: { type: Type.STRING },
        bloodType: { type: Type.STRING },
        height: { type: Type.STRING },
        occupation: { type: Type.STRING },
        distinguishingMarks: { type: Type.STRING },
        address: { type: Type.STRING },
        issueDate: { type: Type.STRING },
        cardType: {
          type: Type.STRING,
          description: 'One of: citizen (နိုင် - pink), associate (ဧည့် - green), naturalized (ပြု - blue).',
        },
      },
    },
    householdDraft: {
      type: Type.OBJECT,
      nullable: true,
      description: 'Populate ONLY if the file contains a Myanmar Household Registration List (အိမ်ထောင်စုလူဦးရေစာရင်း / ပုံစံ ၆၆/၆). Otherwise null.',
      properties: {
        serialNumber: { type: Type.STRING },
        householdCode: { type: Type.STRING },
        issuingOffice: { type: Type.STRING },
        region: { type: Type.STRING },
        township: { type: Type.STRING },
        wardOrVillage: { type: Type.STRING },
        streetAddress: { type: Type.STRING },
        houseNumber: { type: Type.STRING },
        issueDate: { type: Type.STRING },
        members: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              fullName: { type: Type.STRING },
              relationship: { type: Type.STRING },
              gender: { type: Type.STRING },
              dateOfBirth: { type: Type.STRING },
              fatherName: { type: Type.STRING },
              motherName: { type: Type.STRING },
              raceReligion: { type: Type.STRING },
              nrcNumber: { type: Type.STRING },
              occupation: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
          },
        },
      },
    },
  },
  required: ['title', 'category', 'summary', 'keyPoints', 'extractedFields', 'warnings', 'suggestedQuestions'],
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Allow Capacitor Android APK (https://localhost) and configured APP_URL to call /api/*
  const allowedOrigins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'http://localhost:3000',
    'capacitor://localhost',
    'ionic://localhost',
  ]);
  const envAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envAppUrl && envAppUrl !== 'MY_APP_URL') {
    allowedOrigins.add(envAppUrl);
  }

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (typeof origin === 'string' && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.post('/api/documents/analyze', upload.single('file'), async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        code: 'NO_FILE',
        error: 'Please upload a PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), or image file.',
        errorMy: 'PDF၊ Word (.docx)၊ Excel (.xlsx)၊ PowerPoint (.pptx) သို့မဟုတ် ပုံဖိုင်တစ်ခု ရွေးချယ်တင်ပေးပါ။',
      });
      return;
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      res.status(415).json({
        code: 'UNSUPPORTED_FILE',
        error: 'Unsupported file format. Supported: PDF, DOCX, XLSX, PPTX, JPG, PNG, WEBP.',
        errorMy: 'ဖိုင်အမျိုးအစား မပံ့ပိုးပါ။ PDF, DOCX, XLSX, PPTX, JPG, PNG, WEBP ဖိုင်များသာ တင်နိုင်ပါသည်။',
      });
      return;
    }

    const rawLang = typeof req.body?.language === 'string' ? req.body.language : 'my';
    const language = ['my', 'en', 'blk', 'shn'].includes(rawLang) ? rawLang : 'my';
    const hint = typeof req.body?.hint === 'string' ? req.body.hint : 'general';

    let prepared: PreparedFilePart | null = null;
    try {
      const ai = getGeminiClient();
      prepared = await prepareFilePart(ai, file, mimeType);

      const languageRule =
        language === 'en'
          ? 'Write title, summary, keyPoints, field labels, warnings, and suggestedQuestions in clear, concise English. Keep exact Myanmar proper names, addresses, and NRC numbers faithful to the document (include Latin transliteration in parentheses only if helpful).'
          : language === 'blk'
          ? "Write title, summary, keyPoints, field labels, warnings, and suggestedQuestions in natural, polite Pa'O language (ပအိုဝ်းဘာႏသာႏ) using standard Unicode Myanmar script. Keep exact original proper names, NRC numbers, dates, and official Burmese terms faithful to the document."
          : language === 'shn'
          ? 'Write title, summary, keyPoints, field labels, warnings, and suggestedQuestions in natural, polite Shan language (လိၵ်ႈတႆး) using standard Unicode Shan script. Keep exact original proper names, NRC numbers, dates, and official Burmese terms faithful to the document.'
          : 'Write title, summary, keyPoints, field labels, warnings, and suggestedQuestions in natural, polite Myanmar Unicode (Burmese). Keep exact proper names, numbers, dates, Excel cells, and English terms faithful to the original document.';

      const hintNote =
        hint === 'nrc'
          ? 'User indicates this may be a Myanmar NRC card (မှတ်ပုံတင်). Carefully read and populate nrcDraft if applicable.'
          : hint === 'household'
          ? 'User indicates this may be a Myanmar Household Registration List (အိမ်ထောင်စုလူဦးရေစာရင်း / ပုံစံ ၆၆/၆). Carefully read every row and populate householdDraft.members if applicable.'
          : 'Automatically detect whether this is a Myanmar NRC card, Household Registration List (Form 66/6), passport, driving license, certificate, spreadsheet, slide deck, report, or other document.';

      const prompt = [
        `Analyze the uploaded file named "${file.originalname}".`,
        hintNote,
        languageRule,
        'Strict grounding rules:',
        '- NEVER invent or guess unreadable numbers, dates, NRC digits, or family members. Leave unreadable/absent fields as empty string "" and mention them in warnings.',
        '- For Excel (.xlsx), inspect sheets, column headers, totals, and key table rows.',
        '- For PowerPoint (.pptx), synthesize slide topics, core figures, and key takeaways.',
        '- For Word (.docx) and PDF (.pdf), extract document purpose, parties, dates, reference numbers, addresses, and obligations.',
        '- Keep Myanmar Unicode strictly standard (never Zawgyi).',
        '- Set category to exactly one of: nrc, household, passport, license, certificate, other.',
      ].join('\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [prepared!.part, { text: prompt }],
          },
          config: {
            systemInstruction:
              'You are a precise document analysis and Myanmar civic record extraction specialist. Output strictly valid JSON matching the schema, grounded solely in the uploaded file.',
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const validCategories = new Set(['nrc', 'household', 'passport', 'license', 'certificate', 'other']);
      const normalizedCategory =
        typeof parsed.category === 'string' && validCategories.has(parsed.category)
          ? parsed.category
          : 'other';

      res.json({
        analysis: {
          ...parsed,
          category: normalizedCategory,
          analyzedAt: new Date().toISOString(),
          model: MODEL_NAME,
          transport: prepared.transport,
        },
      });
    } catch (err: unknown) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    } finally {
      if (prepared) {
        await prepared.cleanup();
      }
    }
  });

  app.post('/api/documents/ask', upload.single('file'), async (req: Request, res: Response) => {
    const file = req.file;
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const rawAskLang = typeof req.body?.language === 'string' ? req.body.language : 'my';
    const language = ['my', 'en', 'blk', 'shn'].includes(rawAskLang) ? rawAskLang : 'my';

    if (!file) {
      res.status(400).json({
        code: 'NO_FILE',
        error: 'Document file is required to answer grounded questions.',
        errorMy: 'မေးခွန်းဖြေကြားရန် မူရင်းဖိုင် လိုအပ်ပါသည်။',
      });
      return;
    }

    if (!question || question.length > 2000) {
      res.status(400).json({
        code: 'INVALID_QUESTION',
        error: 'Please enter a question (under 2000 characters).',
        errorMy: 'မေးမြန်းလိုသော မေးခွန်းကို ရိုက်ထည့်ပေးပါ။',
      });
      return;
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      res.status(415).json({
        code: 'UNSUPPORTED_FILE',
        error: 'Unsupported file format.',
        errorMy: 'ဖိုင်အမျိုးအစား မပံ့ပိုးပါ။',
      });
      return;
    }

    let historyText = '';
    if (typeof req.body?.history === 'string' && req.body.history.trim()) {
      try {
        const parsedHistory = JSON.parse(req.body.history) as Array<{ role?: string; text?: string }>;
        if (Array.isArray(parsedHistory)) {
          const recent = parsedHistory.slice(-8);
          historyText = recent
            .filter((item) => item && typeof item.text === 'string' && item.text.trim())
            .map((item) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.text!.trim()}`)
            .join('\n');
        }
      } catch {
        // Ignore malformed history
      }
    }

    let prepared: PreparedFilePart | null = null;
    try {
      const ai = getGeminiClient();
      prepared = await prepareFilePart(ai, file, mimeType);

      const promptParts = [
        `Document filename: "${file.originalname}"`,
        historyText ? `Previous conversation:\n${historyText}\n` : '',
        `Current question: ${question}`,
        language === 'en'
          ? 'Answer in clear, direct English grounded strictly in this uploaded document. Quote relevant names, rows, slide numbers, or dates where helpful. If the answer is not in the file, clearly say so.'
          : language === 'blk'
          ? "Answer strictly based on this uploaded file in natural, polite Pa'O language (ပအိုဝ်းဘာႏသာႏ, standard Unicode). If the answer is not in the file, state that honestly."
          : language === 'shn'
          ? 'Answer strictly based on this uploaded file in natural, polite Shan language (လိၵ်ႈတႆး, standard Unicode). If the answer is not in the file, state that honestly.'
          : 'ဤတင်ထားသော ဖိုင်ထဲမှ အချက်အလက်များကိုသာ အခြေခံ၍ ရှင်းလင်းယဉ်ကျေးသော မြန်မာ Unicode ဖြင့် တိုက်ရိုက်ဖြေကြားပေးပါ။ ဖိုင်ထဲတွင် မပါဝင်သော အချက်ဖြစ်ပါက မပါဝင်ကြောင်း ရိုးသားစွာ ပြောပြပေးပါ။',
      ].filter(Boolean);

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [prepared!.part, { text: promptParts.join('\n\n') }],
          },
          config: {
            systemInstruction:
              'You answer questions strictly grounded in the user-uploaded file. Never hallucinate IDs, numbers, or facts absent from the file. Keep responses concise, accurate, and easy to scan with short lines when listing multiple items. Use standard Myanmar Unicode when answering in Burmese.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const answer = (response.text ?? '').trim();
      if (!answer) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      res.json({ answer });
    } catch (err: unknown) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    } finally {
      if (prepared) {
        await prepared.cleanup();
      }
    }
  });

  // Multer file-size error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          code: 'FILE_TOO_LARGE',
          error: 'File exceeds the 40 MB maximum limit.',
          errorMy: 'ဖိုင်အရွယ်အစားသည် 40 MB ထက် ကျော်လွန်နေပါသည်။',
        });
        return;
      }
      res.status(400).json({
        code: err.code,
        error: err.message,
        errorMy: 'ဖိုင်တင်ရာတွင် အမှားအယွင်းဖြစ်ပွားပါသည်။',
      });
      return;
    }
    next(err);
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && hasBuiltDist);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltDist) {
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ code: 'NOT_FOUND', error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('*', (_req: Request, res: Response) => {
      res.status(503).send('App is building. Please refresh shortly.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart ID server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
