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

// Defensive HTTP security headers (iframe-friendly for preview environments)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(express.json({ limit: '12mb' }));

const PORT = Number(process.env.PORT) || 3000;

// Generic in-memory sliding-window rate limiter for public API routes
const rateBuckets = new Map<string, number[]>();
function isRateLimited(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(bucketKey) || [];
  const fresh = prev.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    rateBuckets.set(bucketKey, fresh);
    return true;
  }
  fresh.push(now);
  rateBuckets.set(bucketKey, fresh);
  if (rateBuckets.size > 5000) {
    for (const [k, vals] of rateBuckets) {
      if (vals.length === 0 || now - vals[vals.length - 1] > windowMs) {
        rateBuckets.delete(k);
      }
    }
  }
  return false;
}

function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioAiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function requireAiClient(res: express.Response): GoogleGenAI | null {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI features are waiting for GEMINI_API_KEY. Add it in Settings > Secrets and restart the server.',
    });
    return null;
  }
  return ai;
}

function formatError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY is missing')) {
    return { status: 503, message: 'AI tutor is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return { status: 403, message: 'Please check your GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return { status: 429, message: 'AI tutor quota reached for now. Please try again shortly.' };
  }
  return { status: 500, message: 'Could not reach the AI study engine right now. Please try again.' };
}

function getRequestBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[a-zA-Z0-9.:-]+$/i.test(configured)) {
    return configured;
  }
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim().toLowerCase();
  const proto = rawProto === 'http' ? 'http' : 'https';
  const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`).split(',')[0].trim();
  const host = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  return `${proto}://${host}`;
}

// Dynamic SEO routes (robots.txt & sitemap.xml with absolute canonical URLs)
app.get('/robots.txt', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /dashboard',
      'Disallow: /login',
      'Disallow: /signup',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      'User-agent: Bingbot',
      'Allow: /',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n'),
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const lastMod = new Date().toISOString().slice(0, 10);
  const urls = [
    { path: '/', priority: '1.0', freq: 'weekly' },
    { path: '/about', priority: '0.8', freq: 'monthly' },
    { path: '/faq', priority: '0.9', freq: 'monthly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/privacy', priority: '0.5', freq: 'yearly' },
    { path: '/terms', priority: '0.5', freq: 'yearly' },
  ];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url>\n    <loc>${baseUrl}${u.path}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
  ].join('\n');
  res.type('application/xml').send(xml);
});

// Rate limit AI endpoints to protect quota and prevent abuse
app.use('/api/study', (req, res, next) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(`study:${ip}`, 25, 60_000)) {
    res.status(429).json({ error: 'Too many AI requests. Please wait a minute and try again.' });
    return;
  }
  next();
});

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

    const cleanQuestion = String(question).trim().slice(0, 1500);
    const parsedImage = parseDataUrl(imageDataUrl);
    if (!cleanQuestion && !parsedImage) {
      res.status(400).json({ error: 'Please type a question or attach a photo of your textbook problem.' });
      return;
    }

    const ai = requireAiClient(res);
    if (!ai) return;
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

    const interaction = await ai.interactions.create({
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
    });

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

    const ai = requireAiClient(res);
    if (!ai) return;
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

    const interaction = await ai.interactions.create({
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
    });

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
    const ai = requireAiClient(res);
    if (!ai) return;

    const interaction = await ai.interactions.create({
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
    });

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

    const ai = requireAiClient(res);
    if (!ai) return;
    const scriptInteraction = await ai.interactions.create({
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
    });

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
    const audioAi = getAudioAiClient();
    if (generateAudio && audioAi) {
      try {
        const ttsInteraction = await audioAi.interactions.create({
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
        });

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

    const ai = requireAiClient(res);
    if (!ai) return;
    const interaction = await ai.interactions.create({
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
    });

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

interface PaymentsStore {
  payment_submissions: PaymentSubmission[];
  users: Record<string, UserEntitlement>;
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
      };
    }
  } catch (err) {
    console.error('Could not read payments store:', err);
  }
  return { payment_submissions: [], users: {} };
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

function saveScreenshotSafely(id: string, dataUrl?: string): { filename: string; mime: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const ext = ALLOWED_SCREENSHOT_MIMES[rawMime];
  if (!ext) return null;

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_SCREENSHOT_BYTES) return null;

  ensureStorageDirs();
  const filename = `${id}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;

  fs.writeFileSync(resolved, buffer);
  return { filename, mime: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime };
}

async function sendEmailPaymentAlert(submission: PaymentSubmission) {
  const recipient = process.env.ALERT_EMAIL?.trim() || '';
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || 'Study Sathi <onboarding@resend.dev>';

  if (!resendKey || !recipient) return;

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
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      console.warn('Resend alert returned non-2xx:', resp.status);
    }
  } catch (err) {
    console.warn('Email payment alert failed (payment still saved):', err);
  }
}

// Public: Submit manual eSewa QR payment proof
app.post('/api/payments/submit', async (req, res) => {
  try {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`payment:${ip}`, 10, 15 * 60_000)) {
      res.status(429).json({ error: 'Too many payment submissions. Please try again in 15 minutes.' });
      return;
    }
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
  const ip = req.ip || 'unknown';
  if (isRateLimited(`paystatus:${ip}`, 30, 60_000)) {
    res.status(429).json({ error: 'Too many status checks. Please wait a minute.' });
    return;
  }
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
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes.' });
    return;
  }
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
  const tmpAuth = `${ADMIN_AUTH_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpAuth, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpAuth, ADMIN_AUTH_FILE);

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

  writePaymentsStore(store);
  res.json({ ok: true, payment: sub });
});

// Public: Contact & Support message submission (rate-limited, validated, stored server-side)
const CONTACT_FILE = path.join(DATA_DIR, 'contact_messages.json');
app.post('/api/contact', (req, res) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(`contact:${ip}`, 5, 15 * 60_000)) {
    res.status(429).json({ error: 'Too many messages sent. Please wait 15 minutes and try again.' });
    return;
  }

  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
  const subject = String(req.body?.subject || 'General Inquiry').trim().slice(0, 120);
  const message = String(req.body?.message || '').trim().slice(0, 2000);

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ error: 'Please write a message of at least 10 characters.' });
    return;
  }

  try {
    ensureStorageDirs();
    let list: { id: string; name: string; email: string; subject: string; message: string; created_at: string }[] = [];
    if (fs.existsSync(CONTACT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONTACT_FILE, 'utf8'));
      if (Array.isArray(parsed)) list = parsed;
    }
    const entry = {
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      created_at: new Date().toISOString(),
    };
    list.unshift(entry);
    const tmpContact = `${CONTACT_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpContact, JSON.stringify(list.slice(0, 500), null, 2), 'utf8');
    fs.renameSync(tmpContact, CONTACT_FILE);
    res.status(201).json({ ok: true, id: entry.id });
  } catch (err) {
    console.error('Error in /api/contact:', err);
    res.status(500).json({ error: 'Could not save your message right now. Please try again.' });
  }
});

// 6. Live API health readiness check (never exposes keys or secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getGeminiApiKey()),
    paymentsConfigured: true,
    emailAlertsConfigured: Boolean(process.env.RESEND_API_KEY?.trim() && process.env.ALERT_EMAIL?.trim()),
    routes: [
      { path: '/api/study/ask', model: 'gemini-helium', role: 'Hint-First Homework Helper' },
      { path: '/api/study/grade-answer', model: 'gemini-helium', role: 'Handwritten Answer Sheet Checker' },
      { path: '/api/study/generate-quiz', model: 'gemini-helium', role: 'Custom Chapter Mock Generator' },
      { path: '/api/study/podcast', model: 'gemini-3.8-flash-tts', role: 'Nepanglish 2-Host Audio Podcast' },
      { path: '/api/study/exam-plan', model: 'gemini-helium', role: '30-Day BS Exam Crash Planner' },
      { path: '/api/contact', model: 'local-store', role: 'Contact & Support Submissions' },
    ],
    checkedAt: new Date().toISOString(),
  });
});

// Safe error handler (prevents raw stack traces or malformed-JSON HTML pages)
app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  if (res.headersSent) {
    next(err);
    return;
  }
  console.error('Unhandled server error:', err instanceof Error ? err.message : err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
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
