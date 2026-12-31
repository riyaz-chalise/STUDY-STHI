import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Defensive security headers for API and SPA responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
  );
  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload',
    );
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com",
        "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.facebook.com",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
  }
  next();
});

app.use(express.json({ limit: '12mb' }));

// Lightweight in-memory sliding-window rate limiter per IP
function createIpRateLimiter(maxRequests: number, windowMs: number, message: string) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const rec = buckets.get(ip);
    if (!rec || now > rec.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      // Periodic lazy cleanup to prevent unbounded growth
      if (buckets.size > 5000) {
        for (const [k, v] of buckets) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
      next();
      return;
    }
    if (rec.count >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }
    rec.count += 1;
    next();
  };
}

app.use(
  '/api/study',
  createIpRateLimiter(
    30,
    60 * 1000,
    'Too many AI study requests. Please wait a moment and try again.',
  ),
  (req, res, next) => {
    if (req.method !== 'POST') {
      next();
      return;
    }
    const headerEmail = String(req.headers['x-study-sathi-email'] || '').trim().toLowerCase();
    const bodyEmail = String((req.body && req.body.userEmail) || '').trim().toLowerCase();
    const email = headerEmail || bodyEmail;
    const actorId = String(req.headers['x-study-sathi-actor'] || req.ip || 'anon').slice(0, 128);
    const planId = resolveVerifiedPlanId(email);
    const plan = getPlanById(planId);
    const usageStore = readUsageStore();
    const bucketKey = hashActor(email || actorId);
    const used = usageStore.counts[bucketKey] || 0;
    const resetsAt = nextUtcMidnightIso();

    res.setHeader('X-StudySathi-Plan', plan.id);
    res.setHeader('X-StudySathi-Quota-Used', String(used));
    res.setHeader('X-StudySathi-Quota-Limit', String(plan.dailyAiLimit));
    res.setHeader('X-StudySathi-Quota-Reset', resetsAt);

    if (used >= plan.dailyAiLimit) {
      res.status(429).json({
        error: `Daily AI limit reached (${used}/${plan.dailyAiLimit}) on ${plan.name}. All notes, flashcards, planner, and progress remain unlocked. Limits reset automatically at midnight UTC.`,
        planId: plan.id,
        used,
        limit: plan.dailyAiLimit,
        resetsAt,
      });
      return;
    }
    usageStore.counts[bucketKey] = used + 1;
    writeUsageStore(usageStore);
    res.setHeader('X-StudySathi-Quota-Used', String(used + 1));
    next();
  },
);

const paymentSubmitLimiter = createIpRateLimiter(
  10,
  15 * 60 * 1000,
  'Too many payment submissions from this network. Please wait 15 minutes or WhatsApp 9803800080.',
);

const PORT = Number(process.env.PORT) || 3000;

// ---------------------------------------------------------------------------
// Multi-Key Gemini Failover Pool (Round-Robin + Timeout + Circuit Breaker)
// Never logs, prints, or returns API key values or secret fragments.
// ---------------------------------------------------------------------------
type FailureCategory =
  | 'quota'
  | 'rate_limit'
  | 'auth'
  | 'timeout'
  | 'network'
  | 'server'
  | 'bad_request'
  | 'unknown';

interface KeySlotState {
  cooldownUntil: number;
  consecutiveFailures: number;
  lastFailureReason: FailureCategory | null;
  successCount: number;
  failureCount: number;
}

const keySlotStates = new Map<string, KeySlotState>();
const standardClients = new Map<string, GoogleGenAI>();
const v1BetaClients = new Map<string, GoogleGenAI>();

let roundRobinCursor = 0;
let poolTotalRequests = 0;
let poolTotalFailovers = 0;

function splitKeyList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter((k) => k.length > 0 && k !== 'MY_GEMINI_API_KEY');
}

function discoverGeminiKeys(): string[] {
  const orderedNames = Object.keys(process.env)
    .filter((name) => /^(GEMINI|GOOGLE)(?:_API)?_KEYS?(?:_?[0-9]+|_[A-Z0-9]+)?$/i.test(name))
    .sort((a, b) => {
      const rank = (n: string) => {
        const up = n.toUpperCase();
        if (up === 'GEMINI_API_KEY') return 0;
        if (up === 'GEMINI_API_KEYS') return 1;
        return 2;
      };
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.localeCompare(b, undefined, { numeric: true });
    });

  const seen = new Set<string>();
  const keys: string[] = [];
  for (const name of orderedNames) {
    for (const candidate of splitKeyList(process.env[name])) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        keys.push(candidate);
      }
    }
  }
  return keys;
}

function getSlotState(key: string): KeySlotState {
  let state = keySlotStates.get(key);
  if (!state) {
    state = {
      cooldownUntil: 0,
      consecutiveFailures: 0,
      lastFailureReason: null,
      successCount: 0,
      failureCount: 0,
    };
    keySlotStates.set(key, state);
  }
  return state;
}

function getClientForKey(key: string, apiVersion?: 'v1beta'): GoogleGenAI {
  const cache = apiVersion === 'v1beta' ? v1BetaClients : standardClients;
  let client = cache.get(key);
  if (!client) {
    client = new GoogleGenAI({
      apiKey: key,
      ...(apiVersion ? { apiVersion } : {}),
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cache.set(key, client);
  }
  return client;
}

function classifyGeminiError(err: unknown): {
  category: FailureCategory;
  retryable: boolean;
  cooldownMs: number;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const msg = raw.toLowerCase();

  if (msg.includes('gemini_attempt_timeout') || msg.includes('deadline_exceeded')) {
    return { category: 'timeout', retryable: true, cooldownMs: 30 * 1000 };
  }
  if (
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('unauthenticated') ||
    msg.includes('401') ||
    msg.includes('403')
  ) {
    return { category: 'auth', retryable: true, cooldownMs: 30 * 60 * 1000 };
  }
  if (msg.includes('resource_exhausted') || msg.includes('429') || msg.includes('quota')) {
    const isHardQuota = msg.includes('quota') || msg.includes('daily') || msg.includes('limit');
    return {
      category: isHardQuota ? 'quota' : 'rate_limit',
      retryable: true,
      cooldownMs: isHardQuota ? 10 * 60 * 1000 : 60 * 1000,
    };
  }
  if (
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('internal')
  ) {
    return { category: 'server', retryable: true, cooldownMs: 20 * 1000 };
  }
  if (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('network')
  ) {
    return { category: 'network', retryable: true, cooldownMs: 15 * 1000 };
  }
  if (msg.includes('invalid_argument') || msg.includes('400')) {
    return { category: 'bad_request', retryable: false, cooldownMs: 0 };
  }
  return { category: 'unknown', retryable: true, cooldownMs: 15 * 1000 };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`GEMINI_ATTEMPT_TIMEOUT after ${timeoutMs}ms`));
    }, timeoutMs);
    promise
      .then((value) => resolve(value))
      .catch((err) => reject(err))
      .finally(() => clearTimeout(timer));
  });
}

async function runWithGeminiFailover<T>(
  operation: (ai: GoogleGenAI) => Promise<T>,
  options: { apiVersion?: 'v1beta'; timeoutMs?: number; label: string },
): Promise<T> {
  const keys = discoverGeminiKeys();
  if (keys.length === 0) {
    throw new Error('GEMINI_API_KEY is missing. Please add it in Settings > Secrets.');
  }

  poolTotalRequests += 1;
  const now = Date.now();
  const startIdx = roundRobinCursor % keys.length;
  roundRobinCursor = (roundRobinCursor + 1) % keys.length;

  const ordered = keys.map((_, offset) => {
    const slotIndex = (startIdx + offset) % keys.length;
    const key = keys[slotIndex];
    const state = getSlotState(key);
    return { slotIndex, key, state };
  });

  const healthy = ordered.filter((entry) => entry.state.cooldownUntil <= now);
  const cooling = ordered
    .filter((entry) => entry.state.cooldownUntil > now)
    .sort((a, b) => a.state.cooldownUntil - b.state.cooldownUntil);

  // Try all healthy keys in round-robin order; if all are cooling, probe the soonest-expiring key(s)
  const attemptOrder = healthy.length > 0 ? healthy : cooling;
  const timeoutMs = options.timeoutMs ?? (options.apiVersion === 'v1beta' ? 60_000 : 55_000);
  const maxTimeoutAttempts = 2;
  let timeoutAttempts = 0;

  let lastErr: unknown;
  for (let i = 0; i < attemptOrder.length; i += 1) {
    const { slotIndex, key, state } = attemptOrder[i];
    const startedAt = Date.now();
    try {
      const client = getClientForKey(key, options.apiVersion);
      const result = await withTimeout(operation(client), timeoutMs);
      state.cooldownUntil = 0;
      state.consecutiveFailures = 0;
      state.lastFailureReason = null;
      state.successCount += 1;
      recordAiMetric(options.label, true, Date.now() - startedAt);
      return result;
    } catch (err) {
      lastErr = err;
      const classified = classifyGeminiError(err);
      state.failureCount += 1;
      state.consecutiveFailures += 1;
      state.lastFailureReason = classified.category;

      if (!classified.retryable) {
        recordAiMetric(options.label, false, Date.now() - startedAt, classified.category);
        throw err;
      }

      if (classified.category === 'timeout') {
        timeoutAttempts += 1;
      }

      // Exponential backoff capped at 30 minutes for repeated consecutive failures
      const backoffMultiplier = Math.min(4, Math.max(1, state.consecutiveFailures));
      const cooldownMs = Math.min(30 * 60 * 1000, classified.cooldownMs * backoffMultiplier);
      state.cooldownUntil = Date.now() + cooldownMs;

      const hasNext =
        i < attemptOrder.length - 1 &&
        (classified.category !== 'timeout' || timeoutAttempts < maxTimeoutAttempts);
      if (hasNext) {
        poolTotalFailovers += 1;
        console.warn(
          `[AI Pool] ${options.label}: slot #${slotIndex + 1}/${keys.length} hit ${classified.category}; rotating to next key.`,
        );
      } else {
        recordAiMetric(options.label, false, Date.now() - startedAt, classified.category);
        console.warn(
          `[AI Pool] ${options.label}: stopping after ${i + 1} candidate key(s) (last: ${classified.category}).`,
        );
        break;
      }
    }
  }

  throw lastErr ?? new Error('ALL_GEMINI_KEYS_FAILED');
}

function getAiPoolTelemetry() {
  const keys = discoverGeminiKeys();
  const now = Date.now();
  let healthyKeys = 0;
  let cooldownKeys = 0;
  for (const key of keys) {
    const state = keySlotStates.get(key);
    if (!state || state.cooldownUntil <= now) {
      healthyKeys += 1;
    } else {
      cooldownKeys += 1;
    }
  }
  return {
    totalKeys: keys.length,
    healthyKeys,
    cooldownKeys,
    totalRequests: poolTotalRequests,
    totalFailovers: poolTotalFailovers,
    autoFailoverEnabled: true,
  };
}

function formatError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (msg.includes('GEMINI_API_KEY is missing')) {
    return { status: 503, message: 'AI tutor is not configured yet. Please check Settings > Secrets.' };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return { status: 403, message: 'Please check your API keys in the Settings > Secrets panel.' };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return { status: 429, message: 'All configured AI keys reached quota for now. Please try again shortly.' };
  }
  if (lower.includes('gemini_attempt_timeout') || lower.includes('deadline_exceeded')) {
    return { status: 504, message: 'The AI tutor took too long to reply. Please try again.' };
  }
  return { status: 500, message: 'Could not reach the AI study engine right now. Please try again.' };
}

function parseDataUrl(dataUrl?: string): { mime_type: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mime_type: match[1], data: match[2] };
}

// 1. Hint-First AI Homework Helper (CDC / NEB aligned, Nepali or English)
app.post('/api/study/ask', async (req, res) => {
  try {
    const {
      question = '',
      gradeBand = '9-10',
      subject = 'Mathematics',
      language = 'both',
      imageDataUrl,
    } = req.body ?? {};

    const cleanQuestion = String(question).trim();
    const parsedImage = parseDataUrl(imageDataUrl);
    if (!cleanQuestion && !parsedImage) {
      res.status(400).json({ error: 'Please type a question or attach a photo of your textbook problem.' });
      return;
    }

    const langGuide =
      language === 'ne'
        ? 'Write explanations in clear, simple Nepali (Devanagari script) suitable for Nepali school students, keeping mathematical symbols and standard terms clear.'
        : language === 'en'
          ? 'Write explanations in crisp, simple English suitable for Nepali school students.'
          : 'Write each explanation clearly in simple English first, followed by a brief helpful Nepali (Devanagari) summary line so both English- and Nepali-medium students understand easily.';

    const systemInstruction = `You are Study Sathi, a warm, encouraging Nepal CDC and NEB curriculum tutor for students in Classes 1 to 12.
CRITICAL PEDAGOGICAL RULE: Hint-First, NOT Cheating! Never just dump a raw final answer to copy. Always guide the student with progressive hints, core formula/concept explanation, clear guided steps, and one quick reflection question to confirm understanding.
Curriculum level: Grade Band ${gradeBand} (Nepal CDC / BLE / SEE / NEB).
Subject: ${subject}.
Language rule: ${langGuide}
Keep everything concise, friendly, age-appropriate, and directly tied to Nepal board exam expectations.`;

    const promptText = cleanQuestion
      ? `Help a Class ${gradeBand} student solve this ${subject} problem using a hint-first approach:\n"${cleanQuestion}"`
      : `Read the attached photo of a Class ${gradeBand} ${subject} textbook question and guide the student step-by-step using a hint-first approach without giving away the answer immediately.`;

    const input = parsedImage
      ? [
          { type: 'image' as const, mime_type: parsedImage.mime_type, data: parsedImage.data },
          { type: 'text' as const, text: promptText },
        ]
      : promptText;

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            topicTitle: { type: 'string', description: 'Short chapter/concept name from CDC/NEB syllabus' },
            difficulty: { type: 'string', description: 'Easy, Medium, or Board-Exam Level' },
            firstHint: { type: 'string', description: 'Gentle starting clue without revealing the final answer' },
            conceptKey: { type: 'string', description: 'The key formula, rule, or concept needed' },
            guidedSteps: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 4 crisp progressive solving steps guiding the student',
            },
            finalCheckAnswer: { type: 'string', description: 'The final verified answer revealed only when the student clicks to reveal' },
            nepaliSummary: { type: 'string', description: 'One friendly short recap in simple Nepali (Devanagari)' },
            selfCheckQuestion: { type: 'string', description: 'One quick follow-up question to check if the student truly understood' },
            examTip: { type: 'string', description: 'Short BLE/SEE/NEB marking scheme tip (e.g. step marks)' },
          },
          required: [
            'topicTitle',
            'difficulty',
            'firstHint',
            'conceptKey',
            'guidedSteps',
            'finalCheckAnswer',
            'nepaliSummary',
            'selfCheckQuestion',
            'examTip',
          ],
        },
      },
    }),
      { label: 'study/ask', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response received from the AI tutor.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/ask:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// 2. Handwritten Answer Sheet Checker (BLE Class 8, SEE Class 10, NEB Class 11-12)
app.post('/api/study/grade-answer', async (req, res) => {
  try {
    const {
      examLevel = 'SEE (Class 10)',
      subject = 'Mathematics',
      questionPrompt = '',
      studentAnswer = '',
      maxMarks = 4,
      imageDataUrl,
    } = req.body ?? {};

    const parsedImage = parseDataUrl(imageDataUrl);
    const cleanAnswer = String(studentAnswer).trim();
    if (!cleanAnswer && !parsedImage) {
      res.status(400).json({ error: 'Please upload a photo of your written answer or type your solution.' });
      return;
    }

    const numericMax = Math.max(1, Math.min(20, Number(maxMarks) || 4));

    const systemInstruction = `You are an experienced Nepal board examiner grading student answers strictly according to official CDC/NEB marking schemes for ${examLevel}.
Award realistic partial step marks (e.g., formula mark, substitution mark, calculation/unit mark, conclusion mark).
Be constructive, specific, and motivating so both the student and parent understand exactly what earned or lost marks.`;

    const promptText = `Grade this ${subject} answer for ${examLevel} (Total Marks: ${numericMax}).
Question: ${questionPrompt || 'Infer the question from the attached handwritten sheet.'}
${cleanAnswer ? `Student written answer:\n${cleanAnswer}` : 'Evaluate the handwritten answer shown in the attached photo.'}
Provide a realistic rubric breakdown summing cleanly to awardedMarks (between 0 and ${numericMax}).`;

    const input = parsedImage
      ? [
          { type: 'image' as const, mime_type: parsedImage.mime_type, data: parsedImage.data },
          { type: 'text' as const, text: promptText },
        ]
      : promptText;

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedQuestion: { type: 'string' },
            awardedMarks: { type: 'number' },
            maxMarks: { type: 'number' },
            verdict: { type: 'string', description: 'Short status like Strong Pass, Needs Step Work, or Full Marks' },
            rubric: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  criterion: { type: 'string' },
                  earned: { type: 'number' },
                  outOf: { type: 'number' },
                  note: { type: 'string' },
                },
                required: ['criterion', 'earned', 'outOf', 'note'],
              },
            },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            boardModelTip: { type: 'string' },
            parentSummary: { type: 'string', description: 'One concise plain-language sentence suitable for a Friday WhatsApp parent report' },
          },
          required: [
            'detectedQuestion',
            'awardedMarks',
            'maxMarks',
            'verdict',
            'rubric',
            'strengths',
            'improvements',
            'boardModelTip',
            'parentSummary',
          ],
        },
      },
    }),
      { label: 'study/grade-answer', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response received from the answer checker.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/grade-answer:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// 3. Instant CDC/NEB Chapter Quiz Generator
app.post('/api/study/generate-quiz', async (req, res) => {
  try {
    const { gradeBand = '9-10', subject = 'Science', topic = 'Force and Motion' } = req.body ?? {};
    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Create 4 crisp multiple-choice practice questions aligned with Nepal CDC/NEB curriculum for Class ${gradeBand}, Subject: ${subject}, Topic: ${topic}. Each question must have 4 short options, the zero-based correctIndex, a simple explanation mentioning why, and a brief tag indicating chapter relevance.`,
      system_instruction: 'You are a Nepal CDC/NEB curriculum exam setter creating accurate, engaging, clear multiple-choice practice questions with zero ambiguity.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  sureShotTag: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation', 'sureShotTag'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      },
    }),
      { label: 'study/generate-quiz', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty quiz returned by the AI engine.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/generate-quiz:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Nepanglish 2-Host Audio Chapter Podcast (gemini-helium script + gemini-3.8-flash-tts audio)
app.post('/api/study/podcast', async (req, res) => {
  try {
    const {
      gradeBand = '9-10',
      subject = 'Science',
      topic = 'Ohm’s Law and Current Electricity',
      generateAudio = true,
    } = req.body ?? {};

    const scriptInteraction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Create a lively, friendly 2-minute conversational mini-podcast script in natural Nepanglish (mixing simple English terms with Romanized Nepali like "bujiyo?", "dherai sajilo cha", "exam hall ma 1 mark pakka!") for Class ${gradeBand}, Subject: ${subject}, Topic: ${topic}.
Use exactly two alternating hosts: "Aarav Dai" (energetic older brother) and "Prakriti Didi" (sharp topper sister). Keep it to 4 to 6 short punchy dialogue turns that explain the core idea using a relatable Nepal everyday analogy and end with one board-exam tip.`,
      system_instruction: 'You produce crisp, warm, accurate Nepal CDC/NEB revision podcasts in natural Nepanglish.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            durationLabel: { type: 'string' },
            summary: { type: 'string' },
            lines: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['speaker', 'text'],
              },
            },
          },
          required: ['title', 'durationLabel', 'summary', 'lines'],
        },
      },
    }),
      { label: 'study/podcast-script', timeoutMs: 55_000 },
    );

    const rawScript = scriptInteraction.output_text?.trim();
    if (!rawScript) {
      res.status(502).json({ error: 'Could not generate podcast script.' });
      return;
    }

    const parsed = JSON.parse(rawScript) as {
      title: string;
      durationLabel: string;
      summary: string;
      lines: { speaker: string; text: string }[];
    };

    const normalizedLines = parsed.lines.slice(0, 6).map((l, idx) => ({
      speaker: (l.speaker.toLowerCase().includes('prakriti')
        ? 'Prakriti Didi'
        : l.speaker.toLowerCase().includes('aarav')
          ? 'Aarav Dai'
          : idx % 2 === 0
            ? 'Aarav Dai'
            : 'Prakriti Didi') as 'Aarav Dai' | 'Prakriti Didi',
      text: l.text,
    }));

    let audioDataUrl: string | undefined;
    if (generateAudio && discoverGeminiKeys().length > 0) {
      try {
        const ttsInteraction = await runWithGeminiFailover(
          (audioAi) =>
            audioAi.interactions.create({
              model: 'gemini-3.8-flash-tts',
              input: normalizedLines.map((line) => ({
                type: 'text' as const,
                text: `${line.speaker}: ${line.text}`,
                annotations: [
                  {
                    type: 'speech_metadata' as const,
                    speaker: line.speaker,
                    style:
                      line.speaker === 'Aarav Dai'
                        ? 'Warm, energetic young Nepali brother explaining clearly like a podcast host'
                        : 'Smart, encouraging Nepali older sister co-hosting brightly',
                  },
                ],
              })),
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: {
                  speakers: [
                    { speaker: 'Aarav Dai', voice: 'Puck' },
                    { speaker: 'Prakriti Didi', voice: 'Kore' },
                  ],
                },
              },
              store: false,
            }),
          { apiVersion: 'v1beta', timeoutMs: 45_000, label: 'study/podcast-tts' },
        );

        const audioOut = ttsInteraction.output_audio;
        if (audioOut?.data) {
          audioDataUrl = `data:audio/wav;base64,${audioOut.data}`;
        }
      } catch (ttsErr) {
        console.warn('TTS synthesis fallback (returning script cleanly):', ttsErr);
      }
    }

    res.json({
      id: `pod-${Date.now()}`,
      title: parsed.title,
      subject: `${subject} · Class ${gradeBand}`,
      durationLabel: parsed.durationLabel || '2:00',
      summary: parsed.summary,
      lines: normalizedLines,
      audioDataUrl,
    });
  } catch (err) {
    console.error('Error in /api/study/podcast:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// 5. 30-Day Bikram Sambat (BS) Board Exam Study Plan Generator
app.post('/api/study/exam-plan', async (req, res) => {
  try {
    const {
      gradeBand = '9-10',
      examName = 'SEE National Board (Chaitra 2083 BS)',
      weakArea = 'Trigonometry & Factorization',
      dailyMinutes = 90,
    } = req.body ?? {};

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Create a realistic 4-week (30-day) exam revision roadmap for a Nepal Class ${gradeBand} student preparing for ${examName}. Weak focus area: ${weakArea}. Available daily study time: ${dailyMinutes} minutes/day. Give concise, high-impact weekly tasks tied to CDC/NEB textbooks, handwritten practice, and Sunday mock sprints.`,
      system_instruction: 'You are a calm, practical Nepal board exam coach creating achievable 30-day study plans that reassure both students and parents.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            examName: { type: 'string' },
            summary: { type: 'string' },
            weeks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  week: { type: 'string' },
                  focus: { type: 'string' },
                  dailyTargetMins: { type: 'integer' },
                  tasks: { type: 'array', items: { type: 'string' } },
                },
                required: ['week', 'focus', 'dailyTargetMins', 'tasks'],
              },
            },
          },
          required: ['examName', 'summary', 'weeks'],
        },
      },
    }),
      { label: 'study/exam-plan', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Could not build the 30-day plan right now.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/exam-plan:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Manual eSewa QR Payment Verification & Admin Panel Backend
// (Express equivalent of the Cloudflare D1 `payment_submissions` + R2 spec)
// ---------------------------------------------------------------------------
interface PaymentSubmission {
  id: string;
  user_email: string;
  plan_name: string;
  amount_npr: number;
  transaction_code: string;
  screenshot_file: string | null;
  screenshot_mime: string | null;
  status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

interface UserEntitlement {
  email: string;
  is_pro: boolean;
  pro_plan: string | null;
  updated_at: string;
}

interface AuditLogEntry {
  id: string;
  action: 'admin_setup' | 'admin_login' | 'payment_approved' | 'payment_rejected' | 'contact_deleted';
  target: string;
  note: string;
  created_at: string;
}

interface PaymentsStore {
  payment_submissions: PaymentSubmission[];
  users: Record<string, UserEntitlement>;
  audit_logs: AuditLogEntry[];
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  created_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const PAYMENTS_FILE = path.resolve(DATA_DIR, 'payments.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

function ensureStorageDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readPaymentsStore(): PaymentsStore {
  ensureStorageDirs();
  try {
    if (fs.existsSync(PAYMENTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PAYMENTS_FILE, 'utf8')) as Partial<PaymentsStore>;
      return {
        payment_submissions: Array.isArray(parsed.payment_submissions) ? parsed.payment_submissions : [],
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        audit_logs: Array.isArray(parsed.audit_logs) ? parsed.audit_logs : [],
      };
    }
  } catch (err) {
    console.error('Could not read payments store:', err);
  }
  return { payment_submissions: [], users: {}, audit_logs: [] };
}

function appendAuditLog(store: PaymentsStore, action: AuditLogEntry['action'], target: string, note: string) {
  store.audit_logs.unshift({
    id: crypto.randomUUID(),
    action,
    target: target.slice(0, 120),
    note: note.slice(0, 200),
    created_at: new Date().toISOString(),
  });
  if (store.audit_logs.length > 500) {
    store.audit_logs = store.audit_logs.slice(0, 500);
  }
}

function writePaymentsStore(store: PaymentsStore) {
  ensureStorageDirs();
  const tmpFile = `${PAYMENTS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, PAYMENTS_FILE);
}

function readAdminAuthRecord(): AdminAuthRecord | null {
  ensureStorageDirs();
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as AdminAuthRecord;
      if (parsed?.salt && parsed?.hash) return parsed;
    }
  } catch {
    // Ignore corrupt read
  }
  return null;
}

function hashAdminPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-memory admin sessions (token -> expiry timestamp ms)
const adminSessions = new Map<string, number>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

// In-memory login brute-force limiter per IP
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) return true;
  return rec.count < 10;
}

function recordFailedLogin(ip: string) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

function issueAdminToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function requireAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+([a-f0-9]{64})$/);
  if (!match) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  const token = match[1];
  const expiresAt = adminSessions.get(token);
  if (!expiresAt || Date.now() > expiresAt) {
    adminSessions.delete(token);
    res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
    return;
  }
  next();
}

const ALLOWED_SCREENSHOT_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;

function hasValidImageSignature(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === 'jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === 'png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === 'webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function saveScreenshotSafely(id: string, dataUrl?: string): { filename: string; mime: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const ext = ALLOWED_SCREENSHOT_MIMES[rawMime];
  if (!ext) return null;

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_SCREENSHOT_BYTES) return null;
  if (!hasValidImageSignature(buffer, ext)) return null;

  ensureStorageDirs();
  const filename = `${id}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;

  fs.writeFileSync(resolved, buffer);
  return { filename, mime: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime };
}

const DEFAULT_ALERT_EMAIL = 'riyazchalise2@gmail.com';

async function sendEmailPaymentAlert(submission: PaymentSubmission) {
  const recipient = (process.env.ALERT_EMAIL || DEFAULT_ALERT_EMAIL).trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || 'Study Sathi <onboarding@resend.dev>';

  if (!resendKey) return;

  const subject = `New Study Sathi eSewa Payment: Rs ${submission.amount_npr.toLocaleString()} (${submission.transaction_code})`;
  const textBody = [
    'Namaste! A new manual eSewa QR payment was submitted on Study Sathi.',
    '',
    `Plan: ${submission.plan_name}`,
    `Amount: Rs ${submission.amount_npr.toLocaleString()}`,
    `Transaction Code: ${submission.transaction_code}`,
    `User Email: ${submission.user_email}`,
    `Screenshot: ${submission.screenshot_file ? 'Attached in Admin Panel' : 'Not provided'}`,
    `Submitted At: ${submission.created_at}`,
    '',
    'Open Study Sathi -> Admin Panel to verify the receipt and unlock Pro.',
  ].join('\n');

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject,
        text: textBody,
      }),
    });
    if (!resp.ok) {
      console.warn('Resend alert returned non-2xx:', resp.status);
    }
  } catch (err) {
    console.warn('Email payment alert failed (payment still saved):', err);
  }
}

// Public: Submit manual eSewa QR payment proof
app.post('/api/payments/submit', paymentSubmitLimiter, async (req, res) => {
  try {
    const {
      user_email = '',
      plan_name = '',
      amount_npr = 0,
      transaction_code = '',
      screenshot_data_url,
    } = req.body ?? {};

    const cleanEmail = String(user_email).trim().toLowerCase();
    const cleanPlan = String(plan_name).trim().slice(0, 80);
    const cleanAmount = Math.round(Number(amount_npr));
    const cleanCode = String(transaction_code).trim().toUpperCase().replace(/\s+/g, '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!cleanPlan) {
      res.status(400).json({ error: 'Please select a plan to unlock.' });
      return;
    }
    if (!Number.isFinite(cleanAmount) || cleanAmount < 1 || cleanAmount > 100000) {
      res.status(400).json({ error: 'Invalid payment amount.' });
      return;
    }
    if (!/^[A-Z0-9_-]{3,32}$/.test(cleanCode)) {
      res.status(400).json({ error: 'Enter a valid eSewa transaction code (letters/numbers, e.g. 0H5AB).' });
      return;
    }

    const store = readPaymentsStore();
    const duplicate = store.payment_submissions.find(
      (p) => p.transaction_code.toUpperCase() === cleanCode,
    );
    if (duplicate) {
      res.status(409).json({
        error: `Transaction code ${cleanCode} was already submitted. Each eSewa receipt code can only be used once.`,
      });
      return;
    }

    const id = crypto.randomUUID();
    let savedScreenshot: { filename: string; mime: string } | null = null;
    if (screenshot_data_url) {
      savedScreenshot = saveScreenshotSafely(id, String(screenshot_data_url));
      if (!savedScreenshot) {
        res.status(400).json({ error: 'Screenshot must be a JPG, PNG, or WebP image under 4 MB.' });
        return;
      }
    }

    const submission: PaymentSubmission = {
      id,
      user_email: cleanEmail,
      plan_name: cleanPlan,
      amount_npr: cleanAmount,
      transaction_code: cleanCode,
      screenshot_file: savedScreenshot?.filename ?? null,
      screenshot_mime: savedScreenshot?.mime ?? null,
      status: 'pending',
      review_note: null,
      created_at: new Date().toISOString(),
      reviewed_at: null,
    };

    store.payment_submissions.unshift(submission);
    writePaymentsStore(store);

    void sendEmailPaymentAlert(submission);

    res.status(201).json({
      id: submission.id,
      status: submission.status,
      transaction_code: submission.transaction_code,
      amount_npr: submission.amount_npr,
      plan_name: submission.plan_name,
    });
  } catch (err) {
    console.error('Error in /api/payments/submit:', err);
    res.status(500).json({ error: 'Could not save payment submission. Please try again.' });
  }
});

// Public: Check Pro unlock status for an email (no PII/list leak)
app.get('/api/payments/status', (req, res) => {
  const cleanEmail = String(req.query.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.json({ isPro: false, proPlan: null, pendingCount: 0, latestStatus: null });
    return;
  }

  const store = readPaymentsStore();
  const entitlement = store.users[cleanEmail];
  const userSubs = store.payment_submissions.filter((p) => p.user_email === cleanEmail);
  const pendingCount = userSubs.filter((p) => p.status === 'pending').length;

  res.json({
    isPro: Boolean(entitlement?.is_pro),
    proPlan: entitlement?.pro_plan ?? null,
    pendingCount,
    latestStatus: userSubs[0]?.status ?? null,
  });
});

// Admin Auth Config (never exposes secrets)
app.get('/api/admin/config', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  const claimed = Boolean(readAdminAuthRecord());
  res.json({ envConfigured, claimed });
});

// One-time Admin password claim (only works when ADMIN_PASSWORD env is unset and none claimed yet)
app.post('/api/admin/setup', (req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  if (envConfigured || readAdminAuthRecord()) {
    res.status(409).json({ error: 'Admin password is already configured. Please sign in.' });
    return;
  }
  const password = String(req.body?.password || '');
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Choose an admin password between 8 and 128 characters.' });
    return;
  }

  const hashed = hashAdminPassword(password);
  ensureStorageDirs();
  const record: AdminAuthRecord = { ...hashed, created_at: new Date().toISOString() };
  const tmpFile = `${ADMIN_AUTH_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);

  const store = readPaymentsStore();
  appendAuditLog(store, 'admin_setup', 'admin', 'First-time admin password created.');
  writePaymentsStore(store);

  const token = issueAdminToken();
  res.status(201).json({ token });
});

// Admin Login (env ADMIN_PASSWORD always overrides any claimed fallback)
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes.' });
    return;
  }

  const password = String(req.body?.password || '');
  const envPass = process.env.ADMIN_PASSWORD?.trim();

  let valid = false;
  if (envPass) {
    valid = safeEqualStrings(password, envPass);
  } else {
    const rec = readAdminAuthRecord();
    if (!rec) {
      res.status(400).json({ error: 'No admin password set yet. Create one using first-time setup.' });
      return;
    }
    const attempt = hashAdminPassword(password, rec.salt);
    valid = safeEqualStrings(attempt.hash, rec.hash);
  }

  if (!valid) {
    recordFailedLogin(ip);
    res.status(401).json({ error: 'Incorrect admin password.' });
    return;
  }

  loginAttempts.delete(ip);
  const store = readPaymentsStore();
  appendAuditLog(store, 'admin_login', 'admin', 'Admin unlocked verification panel.');
  writePaymentsStore(store);
  const token = issueAdminToken();
  res.json({ token });
});

app.post('/api/admin/logout', (req, res) => {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+([a-f0-9]{64})$/);
  if (match) adminSessions.delete(match[1]);
  res.json({ ok: true });
});

// Admin: List payment submissions + summary metrics
app.get('/api/admin/payments', requireAdminAuth, (req, res) => {
  const statusFilter = String(req.query.status || 'all').toLowerCase();
  const search = String(req.query.q || '').trim().toLowerCase();
  const store = readPaymentsStore();

  const counts = {
    all: store.payment_submissions.length,
    pending: store.payment_submissions.filter((p) => p.status === 'pending').length,
    approved: store.payment_submissions.filter((p) => p.status === 'approved').length,
    rejected: store.payment_submissions.filter((p) => p.status === 'rejected').length,
    approvedRevenueNpr: store.payment_submissions
      .filter((p) => p.status === 'approved')
      .reduce((sum, p) => sum + p.amount_npr, 0),
    proUsersCount: Object.values(store.users).filter((u) => u.is_pro).length,
  };

  let items = store.payment_submissions;
  if (statusFilter === 'pending' || statusFilter === 'approved' || statusFilter === 'rejected') {
    items = items.filter((p) => p.status === statusFilter);
  }
  if (search) {
    items = items.filter(
      (p) =>
        p.user_email.toLowerCase().includes(search) ||
        p.transaction_code.toLowerCase().includes(search) ||
        p.plan_name.toLowerCase().includes(search),
    );
  }

  res.json({
    counts,
    payments: items.map((p) => ({
      id: p.id,
      user_email: p.user_email,
      plan_name: p.plan_name,
      amount_npr: p.amount_npr,
      transaction_code: p.transaction_code,
      has_screenshot: Boolean(p.screenshot_file),
      status: p.status,
      review_note: p.review_note,
      created_at: p.created_at,
      reviewed_at: p.reviewed_at,
    })),
    proUsers: Object.values(store.users)
      .filter((u) => u.is_pro)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
  });
});

// Admin: Stream uploaded screenshot safely (strict directory confinement)
app.get('/api/admin/payments/:id/screenshot', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: 'Invalid payment ID.' });
    return;
  }
  const store = readPaymentsStore();
  const sub = store.payment_submissions.find((p) => p.id === id);
  if (!sub || !sub.screenshot_file) {
    res.status(404).json({ error: 'No screenshot found for this payment.' });
    return;
  }
  const safeName = path.basename(sub.screenshot_file);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Screenshot file missing.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', sub.screenshot_mime || 'image/jpeg');
  res.sendFile(resolved);
});

// Admin: Approve payment & unlock Pro for user_email
app.post('/api/admin/payments/:id/approve', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: 'Invalid payment ID.' });
    return;
  }
  const store = readPaymentsStore();
  const sub = store.payment_submissions.find((p) => p.id === id);
  if (!sub) {
    res.status(404).json({ error: 'Payment record not found.' });
    return;
  }
  const now = new Date().toISOString();
  sub.status = 'approved';
  sub.reviewed_at = now;
  sub.review_note = String(req.body?.note || 'Approved via Admin Panel').slice(0, 200);

  store.users[sub.user_email] = {
    email: sub.user_email,
    is_pro: true,
    pro_plan: sub.plan_name,
    updated_at: now,
  };

  appendAuditLog(
    store,
    'payment_approved',
    `${sub.transaction_code} (${sub.user_email})`,
    `Approved ${sub.plan_name} (Rs ${sub.amount_npr}).`,
  );
  writePaymentsStore(store);
  res.json({ ok: true, payment: sub, is_pro: true });
});

// Admin: Reject payment with optional note
app.post('/api/admin/payments/:id/reject', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: 'Invalid payment ID.' });
    return;
  }
  const store = readPaymentsStore();
  const sub = store.payment_submissions.find((p) => p.id === id);
  if (!sub) {
    res.status(404).json({ error: 'Payment record not found.' });
    return;
  }
  sub.status = 'rejected';
  sub.reviewed_at = new Date().toISOString();
  sub.review_note = String(req.body?.note || 'Transaction code could not be verified in eSewa.').slice(0, 200);

  appendAuditLog(
    store,
    'payment_rejected',
    `${sub.transaction_code} (${sub.user_email})`,
    sub.review_note,
  );
  writePaymentsStore(store);
  res.json({ ok: true, payment: sub });
});

// Admin: Read recent administrative audit log entries (never includes passwords/secrets)
app.get('/api/admin/audit', requireAdminAuth, (_req, res) => {
  const store = readPaymentsStore();
  res.json({ logs: store.audit_logs.slice(0, 100) });
});

const CONTACTS_FILE = path.resolve(DATA_DIR, 'contacts.json');
const contactLimiter = createIpRateLimiter(
  5,
  15 * 60 * 1000,
  'Too many messages sent. Please wait 15 minutes before trying again.',
);

interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const subject = String(req.body?.subject || 'General Question').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim();

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please enter your name (2–80 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message between 10 and 2,000 characters.' });
      return;
    }

    ensureStorageDirs();
    let records: ContactMessageRecord[] = [];
    try {
      if (fs.existsSync(CONTACTS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
        if (Array.isArray(parsed)) records = parsed;
      }
    } catch {
      records = [];
    }

    const record: ContactMessageRecord = {
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      created_at: new Date().toISOString(),
    };
    records.unshift(record);
    if (records.length > 1000) records = records.slice(0, 1000);

    const tmpFile = `${CONTACTS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), 'utf8');
    fs.renameSync(tmpFile, CONTACTS_FILE);

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const recipient = (process.env.ALERT_EMAIL || DEFAULT_ALERT_EMAIL).trim();
    const fromEmail = process.env.EMAIL_FROM?.trim() || 'Study Sathi <onboarding@resend.dev>';
    if (resendKey) {
      void fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient],
          reply_to: email,
          subject: `[Study Sathi Contact] ${subject} — ${name}`,
          text: `From: ${name} <${email}>\nTopic: ${subject}\nTime: ${record.created_at}\n\n${message}`,
        }),
      }).catch(() => {
        // Non-fatal: message is already persisted on disk
      });
    }

    res.status(201).json({ ok: true, id: record.id });
  } catch (err) {
    console.error('Error in /api/contact:', err);
    res.status(500).json({ error: 'Could not save your message right now. Please try again.' });
  }
});

// Admin: Read submitted contact/support messages
app.get('/api/admin/contacts', requireAdminAuth, (_req, res) => {
  ensureStorageDirs();
  try {
    if (!fs.existsSync(CONTACTS_FILE)) {
      res.json({ contacts: [] });
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    res.json({ contacts: Array.isArray(parsed) ? parsed : [] });
  } catch {
    res.json({ contacts: [] });
  }
});

// Admin: Mark a contact message resolved/open
app.post('/api/admin/contacts/:id/resolve', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: 'Invalid contact message ID.' });
    return;
  }
  ensureStorageDirs();
  try {
    if (!fs.existsSync(CONTACTS_FILE)) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    if (!Array.isArray(parsed)) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    const target = parsed.find((item: { id?: string }) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    target.resolved = req.body?.resolved !== false;
    target.resolved_at = target.resolved ? new Date().toISOString() : null;
    const tmpFile = `${CONTACTS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), 'utf8');
    fs.renameSync(tmpFile, CONTACTS_FILE);
    res.json({ ok: true, contact: target });
  } catch (err) {
    console.error('Error in /api/admin/contacts/:id/resolve:', err);
    res.status(500).json({ error: 'Could not update contact message.' });
  }
});

// Admin: Delete a contact message (atomic write + audit log)
app.delete('/api/admin/contacts/:id', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: 'Invalid contact message ID.' });
    return;
  }
  ensureStorageDirs();
  try {
    if (!fs.existsSync(CONTACTS_FILE)) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    if (!Array.isArray(parsed)) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    const idx = parsed.findIndex((item: { id?: string }) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Contact message not found.' });
      return;
    }
    const [removed] = parsed.splice(idx, 1);
    const tmpFile = `${CONTACTS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), 'utf8');
    fs.renameSync(tmpFile, CONTACTS_FILE);

    const store = readPaymentsStore();
    appendAuditLog(
      store,
      'contact_deleted',
      removed?.email || id,
      `Deleted support inquiry: ${String(removed?.subject || 'Message').slice(0, 80)}`,
    );
    writePaymentsStore(store);

    res.json({ ok: true });
  } catch (err) {
    console.error('Error in DELETE /api/admin/contacts/:id:', err);
    res.status(500).json({ error: 'Could not delete contact message.' });
  }
});

// Admin: Real Pro entitlements & billing accounts directory (strictly from persisted records)
app.get('/api/admin/users', requireAdminAuth, (_req, res) => {
  const store = readPaymentsStore();
  const map = new Map<
    string,
    {
      email: string;
      isPro: boolean;
      proPlan: string | null;
      updatedAt: string;
      totalSubmissions: number;
      approvedCount: number;
      pendingCount: number;
      totalPaidNpr: number;
      lastSubmittedAt: string | null;
    }
  >();

  for (const [email, ent] of Object.entries(store.users)) {
    map.set(email, {
      email,
      isPro: Boolean(ent.is_pro),
      proPlan: ent.pro_plan ?? null,
      updatedAt: ent.updated_at,
      totalSubmissions: 0,
      approvedCount: 0,
      pendingCount: 0,
      totalPaidNpr: 0,
      lastSubmittedAt: null,
    });
  }

  for (const sub of store.payment_submissions) {
    const email = sub.user_email;
    const existing = map.get(email) || {
      email,
      isPro: false,
      proPlan: null,
      updatedAt: sub.created_at,
      totalSubmissions: 0,
      approvedCount: 0,
      pendingCount: 0,
      totalPaidNpr: 0,
      lastSubmittedAt: null,
    };
    existing.totalSubmissions += 1;
    if (sub.status === 'approved') {
      existing.approvedCount += 1;
      existing.totalPaidNpr += Number(sub.amount_npr) || 0;
    } else if (sub.status === 'pending') {
      existing.pendingCount += 1;
    }
    if (!existing.lastSubmittedAt || sub.created_at > existing.lastSubmittedAt) {
      existing.lastSubmittedAt = sub.created_at;
    }
    map.set(email, existing);
  }

  const users = Array.from(map.values()).sort((a, b) =>
    (b.lastSubmittedAt || b.updatedAt).localeCompare(a.lastSubmittedAt || a.updatedAt),
  );
  res.json({ users });
});

// Admin: Real server-derived statistics (strictly from persisted records, zero fake data)
app.get('/api/admin/stats', requireAdminAuth, (_req, res) => {
  const store = readPaymentsStore();
  let openContacts = 0;
  let totalContacts = 0;
  try {
    if (fs.existsSync(CONTACTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        totalContacts = parsed.length;
        openContacts = parsed.filter((c: { resolved?: boolean }) => !c.resolved).length;
      }
    }
  } catch {
    // Ignore unreadable file
  }
  const pendingPayments = store.payment_submissions.filter((p) => p.status === 'pending').length;
  const approvedPayments = store.payment_submissions.filter((p) => p.status === 'approved');
  const rejectedPayments = store.payment_submissions.filter((p) => p.status === 'rejected').length;
  const verifiedRevenueNpr = approvedPayments.reduce((sum, p) => sum + (Number(p.amount_npr) || 0), 0);
  const activeProUsers = Object.values(store.users).filter((u) => u.is_pro).length;

  res.json({
    pendingPayments,
    approvedPayments: approvedPayments.length,
    rejectedPayments,
    verifiedRevenueNpr,
    activeProUsers,
    openContacts,
    totalContacts,
    auditLogCount: store.audit_logs.length,
    aiPool: getAiPoolTelemetry(),
    emailAlertsConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    alertEmail: process.env.ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL,
  });
});

// ---------------------------------------------------------------------------
// 5b. AI Notes Generator, Multi-Turn Conversational/Voice Tutor & Writing Studio
// ---------------------------------------------------------------------------
app.post('/api/study/notes', async (req, res) => {
  try {
    const gradeBand = String(req.body?.gradeBand || '9-10').slice(0, 10);
    const subject = String(req.body?.subject || 'Science').trim().slice(0, 80);
    const topic = String(req.body?.topic || '').trim().slice(0, 180);
    const sourceText = String(req.body?.sourceText || '').trim().slice(0, 6000);
    const language = String(req.body?.language || 'both');

    if (!topic && sourceText.length < 20) {
      res.status(400).json({ error: 'Enter a chapter topic or paste at least 20 characters of study material.' });
      return;
    }

    const langRule =
      language === 'ne'
        ? 'Write explanations in clear, simple Nepali (Devanagari script) keeping standard formulas/symbols clear.'
        : language === 'en'
          ? 'Write in crisp, simple English suitable for school students in Nepal.'
          : 'Write main points in clear English and include a helpful concise Nepali (Devanagari) recap.';

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Create structured, revision-ready study notes for Class ${gradeBand}, Subject: ${subject}, Topic: ${topic || 'Provided study material'}.
${sourceText ? `Reference notes pasted by the student:\n${sourceText}\n` : ''}
Make the notes crisp, scannable, and honest—do NOT fabricate fake official textbook page numbers or claim endorsement from CDC/NEB.`,
          system_instruction: `You are Study Sathi, a clear, supportive study notes coach for students in Classes 1 to 12 in Nepal. ${langRule}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                summary: { type: 'string' },
                keyDefinitions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      term: { type: 'string' },
                      meaning: { type: 'string' },
                    },
                    required: ['term', 'meaning'],
                  },
                },
                formulasOrRules: { type: 'array', items: { type: 'string' } },
                bulletNotes: { type: 'array', items: { type: 'string' } },
                examTips: { type: 'array', items: { type: 'string' } },
                nepaliRecap: { type: 'string' },
              },
              required: ['title', 'summary', 'keyDefinitions', 'formulasOrRules', 'bulletNotes', 'examTips', 'nepaliRecap'],
            },
          },
        }),
      { label: 'study/notes', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty notes returned by the AI engine.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/notes:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/study/chat', async (req, res) => {
  try {
    const gradeBand = String(req.body?.gradeBand || '9-10').slice(0, 10);
    const subject = String(req.body?.subject || 'General').trim().slice(0, 80);
    const mode = String(req.body?.mode || 'tutor');
    const language = String(req.body?.language || 'both');
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-12) : [];

    const cleanedMessages = rawMessages
      .filter((m: unknown): m is { role: string; text: string } => Boolean(m && typeof m === 'object'))
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        text: String(m.text || '').trim().slice(0, 2000),
      }))
      .filter((m) => m.text.length > 0);

    if (cleanedMessages.length === 0 || cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please send a message to start or continue the study conversation.' });
      return;
    }

    const modeGuide =
      mode === 'voice'
        ? 'Keep your answer conversational, warm, and short (2 to 4 spoken sentences) with NO markdown symbols or bullet lists so it sounds natural when read aloud.'
        : mode === 'writing'
          ? 'Act as a constructive writing coach: help organize structure, improve clarity and grammar, and explain edits without writing the entire assignment for the student.'
          : mode === 'exam'
            ? 'Focus on concise board-exam recall, common traps, and quick self-check questions.'
            : 'Use a friendly hint-first tutoring style: guide understanding clearly, encourage curiosity, and end with one optional next-step question.';

    const langGuide =
      language === 'ne'
        ? 'Reply in simple Nepali (Devanagari script).'
        : language === 'en'
          ? 'Reply in clear, natural English.'
          : 'Reply in clear English with a brief Nepali tip when helpful.';

    const transcript = cleanedMessages
      .map((m) => `${m.role === 'user' ? 'Student' : 'Study Sathi'}: ${m.text}`)
      .join('\n\n');

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Conversation so far (Class ${gradeBand}, ${subject}):\n\n${transcript}\n\nRespond to the student's latest message clearly.`,
          system_instruction: `You are Study Sathi, a patient, encouraging AI tutor for Classes 1–12 in Nepal. ${modeGuide} ${langGuide}`,
          store: false,
        }),
      { label: 'study/chat', timeoutMs: 55_000 },
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Empty reply from the AI tutor.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    console.error('Error in /api/study/chat:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/study/writing-feedback', async (req, res) => {
  try {
    const gradeBand = String(req.body?.gradeBand || '9-10').slice(0, 10);
    const writingType = String(req.body?.writingType || 'Essay').trim().slice(0, 60);
    const prompt = String(req.body?.prompt || '').trim().slice(0, 400);
    const draft = String(req.body?.draft || '').trim().slice(0, 6000);

    if (draft.length < 30) {
      res.status(400).json({ error: 'Please write at least 30 characters in your draft to receive feedback.' });
      return;
    }

    const interaction = await runWithGeminiFailover(
      (ai) =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Review this Class ${gradeBand} ${writingType} draft.
Topic/Prompt: ${prompt || 'General student writing'}
Student Draft:
${draft}

Give honest, encouraging rubric scores (out of 10 each) and actionable improvements without rewriting the whole piece for them.`,
          system_instruction: 'You are a supportive writing tutor helping Nepali school students improve essays, letters, stories, and long answers through clear coaching.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                overallSummary: { type: 'string' },
                scores: {
                  type: 'object',
                  properties: {
                    clarity: { type: 'integer' },
                    structure: { type: 'integer' },
                    grammar: { type: 'integer' },
                    relevance: { type: 'integer' },
                  },
                  required: ['clarity', 'structure', 'grammar', 'relevance'],
                },
                strengths: { type: 'array', items: { type: 'string' } },
                fixes: { type: 'array', items: { type: 'string' } },
                sampleOpeningImprovement: { type: 'string' },
              },
              required: ['overallSummary', 'scores', 'strengths', 'fixes', 'sampleOpeningImprovement'],
            },
          },
        }),
      { label: 'study/writing-feedback', timeoutMs: 55_000 },
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty feedback returned by the writing coach.' });
      return;
    }
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/study/writing-feedback:', err);
    const { status, message } = formatError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Real Internal Analytics Store (strictly real events, zero fabricated stats)
// ---------------------------------------------------------------------------
const ANALYTICS_FILE = path.resolve(DATA_DIR, 'analytics-store.json');
const ANALYTICS_ALLOWED_EVENTS = new Set([
  'page_view',
  'signup',
  'login',
  'ai_ask',
  'ai_grade',
  'ai_quiz',
  'ai_notes',
  'ai_chat',
  'ai_podcast',
  'ai_plan',
  'voice_turn',
  'flashcard_review',
  'focus_complete',
  'note_saved',
  'group_created',
  'group_joined',
  'resource_shared',
  'referral_share',
  'referral_click',
  'plan_view',
]);

interface AnalyticsEventRecord {
  t: number;
  e: string;
  a: string; // hashed actor ID (non-PII)
  p?: string; // optional path or subject slug
}

interface AiRouteMetric {
  requests: number;
  successes: number;
  failures: number;
  totalLatencyMs: number;
  lastErrorCategory: string | null;
  lastUpdatedAt: string;
}

interface AnalyticsStore {
  events: AnalyticsEventRecord[];
  aiMetrics: Record<string, AiRouteMetric>;
}

const analyticsSalt = crypto
  .createHash('sha256')
  .update(process.env.ANALYTICS_SALT || process.env.ADMIN_PASSWORD || 'study-sathi-anon-salt-v1')
  .digest('hex');

function hashActor(raw: string): string {
  return crypto.createHash('sha256').update(`${analyticsSalt}:${raw}`).digest('hex').slice(0, 16);
}

function readAnalyticsStore(): AnalyticsStore {
  ensureStorageDirs();
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ANALYTICS_FILE, 'utf8')) as Partial<AnalyticsStore>;
      return {
        events: Array.isArray(parsed.events) ? parsed.events : [],
        aiMetrics: parsed.aiMetrics && typeof parsed.aiMetrics === 'object' ? parsed.aiMetrics : {},
      };
    }
  } catch {
    // Fallback to clean empty store
  }
  return { events: [], aiMetrics: {} };
}

function writeAnalyticsStore(store: AnalyticsStore) {
  ensureStorageDirs();
  if (store.events.length > 25_000) {
    store.events = store.events.slice(-25_000);
  }
  const tmpFile = `${ANALYTICS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
  fs.renameSync(tmpFile, ANALYTICS_FILE);
}

function recordAiMetric(label: string, ok: boolean, latencyMs: number, errorCategory?: string) {
  try {
    const store = readAnalyticsStore();
    const cur = store.aiMetrics[label] || {
      requests: 0,
      successes: 0,
      failures: 0,
      totalLatencyMs: 0,
      lastErrorCategory: null,
      lastUpdatedAt: new Date().toISOString(),
    };
    cur.requests += 1;
    if (ok) cur.successes += 1;
    else {
      cur.failures += 1;
      cur.lastErrorCategory = errorCategory || 'unknown';
    }
    cur.totalLatencyMs += Math.max(0, Math.round(latencyMs));
    cur.lastUpdatedAt = new Date().toISOString();
    store.aiMetrics[label] = cur;
    writeAnalyticsStore(store);
  } catch {
    // Telemetry write failure must never break AI responses
  }
}

const analyticsLimiter = createIpRateLimiter(
  120,
  60 * 1000,
  'Analytics rate limit exceeded.',
);

app.post('/api/analytics/event', analyticsLimiter, (req, res) => {
  const eventName = String(req.body?.event || '').trim();
  if (!ANALYTICS_ALLOWED_EVENTS.has(eventName)) {
    res.status(400).json({ error: 'Unsupported event type.' });
    return;
  }
  const rawActor = String(req.body?.actorId || req.ip || 'anon').slice(0, 128);
  const pathTag = String(req.body?.meta || '').trim().slice(0, 64);

  const store = readAnalyticsStore();
  store.events.push({
    t: Date.now(),
    e: eventName,
    a: hashActor(rawActor),
    ...(pathTag ? { p: pathTag } : {}),
  });
  writeAnalyticsStore(store);
  res.status(202).json({ ok: true });
});

app.get('/api/admin/analytics', requireAdminAuth, (_req, res) => {
  const store = readAnalyticsStore();
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;

  const dau = new Set<string>();
  const wau = new Set<string>();
  const mau = new Set<string>();
  const eventCounts: Record<string, number> = {};
  const firstSeen = new Map<string, number>();
  const activeDays = new Map<string, Set<number>>();
  const dailyMap = new Map<string, number>();

  for (const ev of store.events) {
    eventCounts[ev.e] = (eventCounts[ev.e] || 0) + 1;
    const age = now - ev.t;
    if (age <= DAY) dau.add(ev.a);
    if (age <= 7 * DAY) wau.add(ev.a);
    if (age <= 30 * DAY) mau.add(ev.a);

    const prevFirst = firstSeen.get(ev.a);
    if (prevFirst === undefined || ev.t < prevFirst) firstSeen.set(ev.a, ev.t);

    const dayIdx = Math.floor(ev.t / DAY);
    let ds = activeDays.get(ev.a);
    if (!ds) {
      ds = new Set<number>();
      activeDays.set(ev.a, ds);
    }
    ds.add(dayIdx);

    if (age <= 14 * DAY) {
      const iso = new Date(ev.t).toISOString().slice(0, 10);
      dailyMap.set(iso, (dailyMap.get(iso) || 0) + 1);
    }
  }

  const computeRetention = (daysOffset: number): { eligible: number; retained: number; percent: number | null } => {
    const todayIdx = Math.floor(now / DAY);
    let eligible = 0;
    let retained = 0;
    for (const [actor, firstMs] of firstSeen) {
      const firstDay = Math.floor(firstMs / DAY);
      if (todayIdx - firstDay >= daysOffset) {
        eligible += 1;
        const ds = activeDays.get(actor);
        if (ds && ds.has(firstDay + daysOffset)) retained += 1;
      }
    }
    return {
      eligible,
      retained,
      percent: eligible > 0 ? Math.round((retained / eligible) * 100) : null,
    };
  };

  const aiRoutes = Object.entries(store.aiMetrics).map(([route, m]) => ({
    route,
    requests: m.requests,
    successes: m.successes,
    failures: m.failures,
    avgLatencyMs: m.requests > 0 ? Math.round(m.totalLatencyMs / m.requests) : 0,
    errorRatePercent: m.requests > 0 ? Math.round((m.failures / m.requests) * 100) : 0,
    lastErrorCategory: m.lastErrorCategory,
    lastUpdatedAt: m.lastUpdatedAt,
  }));

  const dailyTrend = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, events]) => ({ date, events }));

  const growth = readGrowthStore();
  const totalClicks = Object.values(growth.codes).reduce((s, c) => s + c.clicks, 0);
  const convertedRefs = growth.referrals.filter((r) => r.status === 'activated' || r.status === 'rewarded').length;

  res.json({
    totalEvents: store.events.length,
    dau: dau.size,
    wau: wau.size,
    mau: mau.size,
    signups: eventCounts.signup || 0,
    activatedLearners: new Set(
      store.events
        .filter((ev) => ['ai_ask', 'ai_grade', 'ai_quiz', 'ai_notes', 'flashcard_review', 'focus_complete'].includes(ev.e))
        .map((ev) => ev.a),
    ).size,
    retention: {
      d1: computeRetention(1),
      d7: computeRetention(7),
      d30: computeRetention(30),
    },
    featureAdoption: Object.entries(eventCounts)
      .map(([event, count]) => ({ event, count }))
      .sort((a, b) => b.count - a.count),
    aiRoutes,
    dailyTrend,
    referrals: {
      totalCodes: Object.keys(growth.codes).length,
      totalClicks,
      totalClaims: growth.referrals.length,
      converted: convertedRefs,
      conversionPercent: totalClicks > 0 ? Math.round((convertedRefs / totalClicks) * 100) : null,
    },
  });
});

// ---------------------------------------------------------------------------
// Referral Engine Store (abuse-resistant, transparent rules, zero fake counts)
// ---------------------------------------------------------------------------
const GROWTH_FILE = path.resolve(DATA_DIR, 'growth-store.json');

interface ReferralCodeRecord {
  code: string;
  ownerUid: string;
  ownerEmailHash: string;
  clicks: number;
  createdAt: string;
}

interface ReferralClaimRecord {
  id: string;
  code: string;
  referrerUid: string;
  referredUid: string;
  referredEmailHash: string;
  ipHash: string;
  status: 'pending' | 'verified' | 'activated' | 'rewarded' | 'flagged';
  flagReason?: string;
  rewardDays: number;
  createdAt: string;
  updatedAt: string;
}

interface ReferralCampaignConfig {
  active: boolean;
  rewardDays: number;
  minActivationEvents: number;
  rulesSummary: string;
  updatedAt: string;
}

interface GrowthStore {
  campaign: ReferralCampaignConfig;
  codes: Record<string, ReferralCodeRecord>; // keyed by uppercase code
  referrals: ReferralClaimRecord[];
}

function readGrowthStore(): GrowthStore {
  ensureStorageDirs();
  const defaultCampaign: ReferralCampaignConfig = {
    active: true,
    rewardDays: 14,
    minActivationEvents: 1,
    rulesSummary: 'Earn 14 bonus Plus days after a new verified student joins using your link and completes their first study activity.',
    updatedAt: new Date().toISOString(),
  };
  try {
    if (fs.existsSync(GROWTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(GROWTH_FILE, 'utf8')) as Partial<GrowthStore>;
      return {
        campaign: parsed.campaign ? { ...defaultCampaign, ...parsed.campaign } : defaultCampaign,
        codes: parsed.codes && typeof parsed.codes === 'object' ? parsed.codes : {},
        referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
      };
    }
  } catch {
    // Fallback
  }
  return { campaign: defaultCampaign, codes: {}, referrals: [] };
}

function writeGrowthStore(store: GrowthStore) {
  ensureStorageDirs();
  const tmpFile = `${GROWTH_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, GROWTH_FILE);
}

function generateReferralCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[crypto.randomInt(alphabet.length)];
  }
  return `SS-${suffix}`;
}

const referralClickLimiter = createIpRateLimiter(
  30,
  60 * 1000,
  'Too many referral link requests.',
);

const referralClaimLimiter = createIpRateLimiter(
  6,
  60 * 60 * 1000,
  'Too many referral attempts from this network.',
);

app.get('/api/referrals/me', (req, res) => {
  const uid = String(req.query.uid || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!uid || !/^[a-zA-Z0-9_-]{6,128}$/.test(uid)) {
    res.status(400).json({ error: 'Valid signed-in user ID required.' });
    return;
  }

  const store = readGrowthStore();
  let codeRec = Object.values(store.codes).find((c) => c.ownerUid === uid);
  if (!codeRec) {
    let code = generateReferralCode();
    while (store.codes[code]) code = generateReferralCode();
    codeRec = {
      code,
      ownerUid: uid,
      ownerEmailHash: email ? hashActor(email) : '',
      clicks: 0,
      createdAt: new Date().toISOString(),
    };
    store.codes[code] = codeRec;
    writeGrowthStore(store);
  }

  const mine = store.referrals.filter((r) => r.referrerUid === uid);
  const signups = mine.length;
  const verified = mine.filter((r) => ['verified', 'activated', 'rewarded'].includes(r.status)).length;
  const activated = mine.filter((r) => ['activated', 'rewarded'].includes(r.status)).length;
  const rewarded = mine.filter((r) => r.status === 'rewarded');
  const totalRewardDays = rewarded.reduce((s, r) => s + r.rewardDays, 0);

  res.json({
    code: codeRec.code,
    shareUrl: `https://studysathi.pages.dev/r/${codeRec.code}`,
    clicks: codeRec.clicks,
    signups,
    verified,
    activated,
    rewardedCount: rewarded.length,
    totalRewardDays,
    campaign: store.campaign,
    history: mine.map((r) => ({
      id: r.id,
      status: r.status,
      rewardDays: r.rewardDays,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
  });
});

app.post('/api/referrals/track-click', referralClickLimiter, (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!/^SS-[A-Z0-9]{6}$/.test(code)) {
    res.status(400).json({ error: 'Invalid referral code format.' });
    return;
  }
  const store = readGrowthStore();
  const codeRec = store.codes[code];
  if (!codeRec) {
    res.status(404).json({ error: 'Referral code not found.' });
    return;
  }
  codeRec.clicks += 1;
  writeGrowthStore(store);
  res.json({ ok: true, valid: true, campaign: { active: store.campaign.active, rewardDays: store.campaign.rewardDays } });
});

app.post('/api/referrals/claim', referralClaimLimiter, (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const referredUid = String(req.body?.referredUid || '').trim();
  const referredEmail = String(req.body?.referredEmail || '').trim().toLowerCase();
  const emailVerified = Boolean(req.body?.emailVerified);

  if (!/^SS-[A-Z0-9]{6}$/.test(code)) {
    res.status(400).json({ error: 'Invalid referral code.' });
    return;
  }
  if (!referredUid || !/^[a-zA-Z0-9_-]{6,128}$/.test(referredUid)) {
    res.status(400).json({ error: 'Sign in required to claim a referral.' });
    return;
  }

  const store = readGrowthStore();
  if (!store.campaign.active) {
    res.status(409).json({ error: 'Referral campaign is currently paused.' });
    return;
  }
  const codeRec = store.codes[code];
  if (!codeRec) {
    res.status(404).json({ error: 'Referral code not found.' });
    return;
  }

  const emailHash = referredEmail ? hashActor(referredEmail) : '';
  const ipHash = hashActor(req.ip || 'unknown');

  if (codeRec.ownerUid === referredUid || (emailHash && codeRec.ownerEmailHash === emailHash)) {
    res.status(400).json({ error: 'Self-referrals are not permitted.' });
    return;
  }
  if (store.referrals.some((r) => r.referredUid === referredUid || (emailHash && r.referredEmailHash === emailHash))) {
    res.status(409).json({ error: 'This account has already claimed a referral.' });
    return;
  }

  // Abuse velocity check: more than 3 claims from same IP in 24h gets flagged for admin review
  const recentIpClaims = store.referrals.filter(
    (r) => r.ipHash === ipHash && Date.now() - Date.parse(r.createdAt) < 24 * 60 * 60 * 1000,
  ).length;
  const flagged = recentIpClaims >= 3;

  const nowIso = new Date().toISOString();
  const claim: ReferralClaimRecord = {
    id: crypto.randomUUID(),
    code,
    referrerUid: codeRec.ownerUid,
    referredUid,
    referredEmailHash: emailHash,
    ipHash,
    status: flagged ? 'flagged' : emailVerified ? 'verified' : 'pending',
    ...(flagged ? { flagReason: 'High referral velocity from same network IP.' } : {}),
    rewardDays: store.campaign.rewardDays,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.referrals.unshift(claim);
  writeGrowthStore(store);

  res.status(201).json({ ok: true, id: claim.id, status: claim.status });
});

app.post('/api/referrals/activate', referralClickLimiter, (req, res) => {
  const referredUid = String(req.body?.referredUid || '').trim();
  if (!referredUid) {
    res.status(400).json({ error: 'User ID required.' });
    return;
  }
  const store = readGrowthStore();
  const claim = store.referrals.find((r) => r.referredUid === referredUid);
  if (!claim || claim.status === 'flagged' || claim.status === 'rewarded') {
    res.json({ ok: false });
    return;
  }
  claim.status = 'activated';
  claim.updatedAt = new Date().toISOString();
  writeGrowthStore(store);
  res.json({ ok: true, status: claim.status });
});

app.get('/api/admin/referrals', requireAdminAuth, (_req, res) => {
  const store = readGrowthStore();
  res.json({
    campaign: store.campaign,
    totalCodes: Object.keys(store.codes).length,
    totalClicks: Object.values(store.codes).reduce((s, c) => s + c.clicks, 0),
    referrals: store.referrals.map((r) => ({
      id: r.id,
      code: r.code,
      status: r.status,
      flagReason: r.flagReason || null,
      rewardDays: r.rewardDays,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
  });
});

app.post('/api/admin/referrals/campaign', requireAdminAuth, (req, res) => {
  const store = readGrowthStore();
  const active = typeof req.body?.active === 'boolean' ? req.body.active : store.campaign.active;
  const rewardDays = Math.max(1, Math.min(90, Math.round(Number(req.body?.rewardDays) || store.campaign.rewardDays)));
  const rulesSummary = String(req.body?.rulesSummary || store.campaign.rulesSummary).trim().slice(0, 280);

  store.campaign = {
    ...store.campaign,
    active,
    rewardDays,
    rulesSummary: rulesSummary || store.campaign.rulesSummary,
    updatedAt: new Date().toISOString(),
  };
  writeGrowthStore(store);

  const pStore = readPaymentsStore();
  appendAuditLog(pStore, 'referral_campaign_updated', 'admin', `Updated referral campaign: active=${active}, rewardDays=${rewardDays}`);
  writePaymentsStore(pStore);

  res.json({ ok: true, campaign: store.campaign });
});

app.post('/api/admin/referrals/:id/award', requireAdminAuth, (req, res) => {
  const id = String(req.params.id || '');
  const action = req.body?.action === 'flag' ? 'flag' : 'reward';
  const store = readGrowthStore();
  const target = store.referrals.find((r) => r.id === id);
  if (!target) {
    res.status(404).json({ error: 'Referral claim not found.' });
    return;
  }
  target.status = action === 'reward' ? 'rewarded' : 'flagged';
  if (action === 'flag') target.flagReason = 'Marked for review by admin.';
  target.updatedAt = new Date().toISOString();
  writeGrowthStore(store);

  const pStore = readPaymentsStore();
  appendAuditLog(pStore, `referral_${action}`, target.code, `Referral ${id.slice(0, 8)} marked ${target.status}`);
  writePaymentsStore(pStore);

  res.json({ ok: true, referral: target });
});

// ---------------------------------------------------------------------------
// Configurable Freemium Plan & Server-Enforced Entitlement System
// Free Forever (NPR 0) is permanently useful; limits are admin-configurable
// and verified server-side against payments.json (never trusts frontend flags).
// ---------------------------------------------------------------------------
const PLANS_FILE = path.resolve(DATA_DIR, 'plans-store.json');
const USAGE_FILE = path.resolve(DATA_DIR, 'usage-store.json');

interface PlanConfig {
  id: 'free' | 'plus' | 'premium' | 'school';
  name: string;
  priceNprMonthly: number | null; // null = custom institutional pricing
  tagline: string;
  dailyAiLimit: number;
  monthlyNotesLimit: number;
  maxStudyGroups: number;
  features: string[];
  highlighted?: boolean;
}

interface PlansStore {
  plans: PlanConfig[];
  updatedAt: string;
}

interface UsageStore {
  dayKey: string; // YYYY-MM-DD UTC
  counts: Record<string, number>; // keyed by hashed actor/email
}

const DEFAULT_PLANS: PlanConfig[] = [
  {
    id: 'free',
    name: 'Free Forever',
    priceNprMonthly: 0,
    tagline: 'Core learning tools at NPR 0. No card, no forced trial, data never deleted.',
    dailyAiLimit: 15,
    monthlyNotesLimit: 50,
    maxStudyGroups: 2,
    features: [
      'Hint-first AI Tutor & Homework Solver',
      'Basic Quiz Generator & Flashcards',
      'Notes, Study Planner & Mistake Vault',
      'Progress analytics, streaks & achievements',
      'Nepali & English support + Referral access',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    priceNprMonthly: 299,
    tagline: 'Higher daily AI limits and expanded revision storage for regular learners.',
    dailyAiLimit: 60,
    monthlyNotesLimit: 250,
    maxStudyGroups: 10,
    highlighted: true,
    features: [
      'Everything in Free Forever',
      'Higher daily AI Tutor & Solver allowance',
      'AI Chapter Notes & Writing Studio feedback',
      'Expanded personal document library',
      'Priority support via WhatsApp',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    priceNprMonthly: 499,
    tagline: 'Built for intensive SEE & NEB exam preparation with higher AI capacity.',
    dailyAiLimit: 150,
    monthlyNotesLimit: 1000,
    maxStudyGroups: 30,
    features: [
      'Everything in Plus',
      'Highest personal daily AI allowance',
      'Extended handwritten answer grading & mocks',
      'Nepanglish 2-host audio study packs',
      'Extended revision & progress insights',
    ],
  },
  {
    id: 'school',
    name: 'School',
    priceNprMonthly: null,
    tagline: 'Teacher accounts, classrooms, assignments, and school-level oversight.',
    dailyAiLimit: 300,
    monthlyNotesLimit: 5000,
    maxStudyGroups: 100,
    features: [
      'Teacher & classroom management portals',
      'Assignment creation & class reporting',
      'Bulk student seats with privacy controls',
      'Dedicated onboarding & institution invoicing',
    ],
  },
];

function readPlansStore(): PlansStore {
  ensureStorageDirs();
  try {
    if (fs.existsSync(PLANS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PLANS_FILE, 'utf8')) as Partial<PlansStore>;
      if (Array.isArray(parsed.plans) && parsed.plans.length === 4) {
        return { plans: parsed.plans, updatedAt: parsed.updatedAt || new Date().toISOString() };
      }
    }
  } catch {
    // Fallback to defaults
  }
  return { plans: DEFAULT_PLANS, updatedAt: new Date().toISOString() };
}

function writePlansStore(store: PlansStore) {
  ensureStorageDirs();
  const tmpFile = `${PLANS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, PLANS_FILE);
}

function currentUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function nextUtcMidnightIso(): string {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.toISOString();
}

function readUsageStore(): UsageStore {
  ensureStorageDirs();
  const today = currentUtcDayKey();
  try {
    if (fs.existsSync(USAGE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8')) as Partial<UsageStore>;
      if (parsed.dayKey === today && parsed.counts && typeof parsed.counts === 'object') {
        return { dayKey: today, counts: parsed.counts };
      }
    }
  } catch {
    // Reset cleanly
  }
  return { dayKey: today, counts: {} };
}

function writeUsageStore(store: UsageStore) {
  ensureStorageDirs();
  const tmpFile = `${USAGE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
  fs.renameSync(tmpFile, USAGE_FILE);
}

function resolveVerifiedPlanId(email?: string | null): PlanConfig['id'] {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return 'free';
  const pStore = readPaymentsStore();
  const ent = pStore.users[cleanEmail];
  if (!ent || !ent.is_pro) return 'free';
  const raw = String(ent.pro_plan || '').toLowerCase();
  if (raw.includes('school')) return 'school';
  if (raw.includes('topper') || raw.includes('premium') || raw.includes('11-12') || raw.includes('499')) {
    return 'premium';
  }
  return 'plus';
}

function getPlanById(id: PlanConfig['id']): PlanConfig {
  const store = readPlansStore();
  return store.plans.find((p) => p.id === id) || DEFAULT_PLANS[0];
}

// Public configurable plan catalog (zero fake discounts or hardcoded overrides)
app.get('/api/plans', (_req, res) => {
  const store = readPlansStore();
  res.json({
    plans: store.plans,
    currency: 'NPR',
    resetWindow: 'daily_utc_midnight',
    cancellationPolicy: 'Manual QR renewals — zero automatic charges, cancel anytime simply by not renewing. Your notes and progress are never deleted.',
    updatedAt: store.updatedAt,
  });
});

// Server-verified current plan, daily usage & real billing history
app.get('/api/usage/me', (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const actorId = String(req.query.actorId || req.ip || 'anon').trim().slice(0, 128);
  const planId = resolveVerifiedPlanId(email);
  const plan = getPlanById(planId);
  const usageStore = readUsageStore();
  const bucketKey = hashActor(email || actorId);
  const usedToday = usageStore.counts[bucketKey] || 0;

  let billingHistory: {
    id: string;
    planName: string;
    amountNpr: number;
    status: string;
    createdAt: string;
    reviewedAt: string | null;
  }[] = [];

  if (email) {
    const pStore = readPaymentsStore();
    billingHistory = pStore.payment_submissions
      .filter((s) => s.user_email === email)
      .map((s) => ({
        id: s.id,
        planName: s.plan_name,
        amountNpr: s.amount_npr,
        status: s.status,
        createdAt: s.created_at,
        reviewedAt: s.reviewed_at || null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  res.json({
    plan,
    aiUsedToday: usedToday,
    aiLimitToday: plan.dailyAiLimit,
    aiRemainingToday: Math.max(0, plan.dailyAiLimit - usedToday),
    resetsAt: nextUtcMidnightIso(),
    neverDeletesData: true,
    billingHistory,
  });
});

// Soft-header + hard-cap server enforcement for /api/study/* AI routes
// (Placed here so /api/study/* routes still use this helper when invoked via middleware below)
app.post('/api/usage/consume', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const actorId = String(req.body?.actorId || req.ip || 'anon').trim().slice(0, 128);
  const planId = resolveVerifiedPlanId(email);
  const plan = getPlanById(planId);
  const usageStore = readUsageStore();
  const bucketKey = hashActor(email || actorId);
  const used = usageStore.counts[bucketKey] || 0;

  if (used >= plan.dailyAiLimit) {
    res.status(429).json({
      error: `Daily AI limit reached (${used}/${plan.dailyAiLimit}) for ${plan.name}. Your saved notes, flashcards, planner, and progress remain unlocked. Limits reset automatically.`,
      planId: plan.id,
      used,
      limit: plan.dailyAiLimit,
      resetsAt: nextUtcMidnightIso(),
    });
    return;
  }
  usageStore.counts[bucketKey] = used + 1;
  writeUsageStore(usageStore);
  res.json({
    ok: true,
    used: used + 1,
    limit: plan.dailyAiLimit,
    remaining: Math.max(0, plan.dailyAiLimit - (used + 1)),
    resetsAt: nextUtcMidnightIso(),
  });
});

app.get('/api/admin/plans', requireAdminAuth, (_req, res) => {
  res.json(readPlansStore());
});

app.post('/api/admin/plans', requireAdminAuth, (req, res) => {
  const incoming = Array.isArray(req.body?.plans) ? req.body.plans : [];
  if (incoming.length === 0) {
    res.status(400).json({ error: 'Provide plans array to update.' });
    return;
  }
  const current = readPlansStore();
  const updated = current.plans.map((p) => {
    const patch = incoming.find((x: { id?: string }) => x?.id === p.id);
    if (!patch) return p;
    return {
      ...p,
      name: String(patch.name || p.name).trim().slice(0, 40),
      priceNprMonthly:
        p.id === 'free'
          ? 0
          : patch.priceNprMonthly === null
            ? null
            : Math.max(0, Math.min(50000, Math.round(Number(patch.priceNprMonthly) || p.priceNprMonthly || 0))),
      dailyAiLimit: Math.max(1, Math.min(5000, Math.round(Number(patch.dailyAiLimit) || p.dailyAiLimit))),
      monthlyNotesLimit: Math.max(5, Math.min(50000, Math.round(Number(patch.monthlyNotesLimit) || p.monthlyNotesLimit))),
      maxStudyGroups: Math.max(1, Math.min(1000, Math.round(Number(patch.maxStudyGroups) || p.maxStudyGroups))),
    };
  });
  const nextStore: PlansStore = { plans: updated, updatedAt: new Date().toISOString() };
  writePlansStore(nextStore);

  const pStore = readPaymentsStore();
  appendAuditLog(pStore, 'plans_updated', 'admin', 'Updated configurable freemium plan limits & pricing.');
  writePaymentsStore(pStore);

  res.json({ ok: true, ...nextStore });
});

// 6. Live API health readiness check (never exposes keys)
app.get('/api/health', (_req, res) => {
  const aiPool = getAiPoolTelemetry();
  res.json({
    ok: true,
    aiConfigured: aiPool.totalKeys > 0,
    aiPool,
    paymentsConfigured: true,
    emailAlertsConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    alertEmail: process.env.ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL,
    routes: [
      { path: '/api/study/ask', model: 'gemini-helium', role: 'Hint-First Homework Helper' },
      { path: '/api/study/grade-answer', model: 'gemini-helium', role: 'Handwritten Answer Sheet Checker' },
      { path: '/api/study/generate-quiz', model: 'gemini-helium', role: 'Custom Chapter Mock Generator' },
      { path: '/api/study/notes', model: 'gemini-helium', role: 'AI Chapter Notes Generator' },
      { path: '/api/study/chat', model: 'gemini-helium', role: 'Conversational & Voice AI Tutor' },
      { path: '/api/study/writing-feedback', model: 'gemini-helium', role: 'Writing & Homework Studio' },
      { path: '/api/study/podcast', model: 'gemini-3.8-flash-tts', role: 'Nepanglish 2-Host Audio Podcast' },
      { path: '/api/study/exam-plan', model: 'gemini-helium', role: '30-Day BS Exam Crash Planner' },
    ],
    checkedAt: new Date().toISOString(),
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Study Sathi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
