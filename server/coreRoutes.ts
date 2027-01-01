import express from 'express';
import crypto from 'crypto';
import {
  acquireInFlightLock,
  createRequestFingerprint,
  formatAiError,
  generateStructuredJson,
  getAiPoolTelemetry,
  getRecentAiErrors,
  releaseInFlightLock,
  streamTutorReply,
} from './aiRouter';
import {
  RegisteredRole,
  SpamReportRecord,
  isUserSuspendedByEmail,
  readPlatformStore,
  recordAiUsageEvent,
  writePlatformStore,
} from './platformStore';

export interface CoreRouteDeps {
  createIpRateLimiter: (maxRequests: number, windowMs: number, message: string) => express.RequestHandler;
  requireAdminAuth: express.RequestHandler;
  readPaymentsStore: () => {
    payment_submissions: Array<{
      id: string;
      user_email: string;
      plan_name: string;
      amount_npr: number;
      status: 'pending' | 'approved' | 'rejected';
      created_at: string;
    }>;
    users: Record<string, { email: string; is_pro: boolean; pro_plan: string | null; updated_at: string }>;
    audit_logs: Array<{ id: string; action: string; target: string; note: string; created_at: string }>;
  };
  appendExternalAudit: (action: string, target: string, note: string) => void;
  getContactsCount: () => { total: number; open: number };
}

// Short-lived single-use parent registration tokens (token -> expiry ms)
const parentSignupTokens = new Map<string, number>();
const PARENT_TOKEN_TTL_MS = 10 * 60 * 1000;

function pruneParentTokens() {
  const now = Date.now();
  for (const [k, exp] of parentSignupTokens) {
    if (now > exp) parentSignupTokens.delete(k);
  }
}

function getConfiguredParentCode(): string {
  return (process.env.PARENT_ACCESS_CODE || process.env.PARENT_CODE || '').trim();
}

function constantTimeCodeMatch(input: string, expected: string): boolean {
  // Hash both sides with SHA-256 to avoid leaking expected length via timing
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sanitizeLanguage(raw?: unknown): 'en' | 'ne' | 'both' {
  if (raw === 'en' || raw === 'ne' || raw === 'both') return raw;
  return 'both';
}

function languageInstruction(lang: 'en' | 'ne' | 'both'): string {
  if (lang === 'ne') {
    return 'Write clearly in natural Nepali (Devanagari script), keeping mathematical/science symbols and standard technical terms accurate.';
  }
  if (lang === 'en') {
    return 'Write clearly in crisp, student-friendly English.';
  }
  return 'Write explanations clearly in English with helpful Nepali (Devanagari) summaries/terms where useful so bilingual Nepali learners grasp concepts effortlessly.';
}

const STUDIO_CONTENT_TYPES = [
  'detailed_notes',
  'short_notes',
  'flashcards',
  'flowchart',
  'mind_map',
  'diagram_image',
  'step_by_step',
  'important_questions',
  'key_concepts',
  'examples_summary',
] as const;

export type StudioContentType = (typeof STUDIO_CONTENT_TYPES)[number];

export function registerCoreRoutes(app: express.Express, deps: CoreRouteDeps) {
  const parentCodeLimiter = deps.createIpRateLimiter(
    5,
    15 * 60 * 1000,
    'Too many access code attempts. Please wait 15 minutes before trying again.',
  );

  const registerLimiter = deps.createIpRateLimiter(
    20,
    15 * 60 * 1000,
    'Too many account registration requests. Please wait a few minutes.',
  );

  const spamReportLimiter = deps.createIpRateLimiter(
    5,
    15 * 60 * 1000,
    'Too many reports submitted recently. Please wait before submitting another.',
  );

  const studioLimiter = deps.createIpRateLimiter(
    25,
    60 * 1000,
    'Too many Learning Studio requests. Please wait a moment and try again.',
  );

  const tutorLimiter = deps.createIpRateLimiter(
    30,
    60 * 1000,
    'Too many AI Tutor messages. Please slow down briefly.',
  );

  const mockLimiter = deps.createIpRateLimiter(
    20,
    60 * 1000,
    'Too many Mock Test requests. Please wait a moment and try again.',
  );

  // -------------------------------------------------------------------------
  // 1. Auth & Parent Access Code Verification (strictly server-side)
  // -------------------------------------------------------------------------
  app.get('/api/auth/parent-code-status', (_req, res) => {
    const store = readPlatformStore();
    res.json({
      configured: true,
      mode: 'student_link_code',
      parentSignupEnabled: store.settings.parentSignupEnabled,
      registrationOpen: store.settings.registrationOpen,
      maintenanceBanner: store.settings.maintenanceBanner || '',
    });
  });

  app.post('/api/auth/verify-parent-code', parentCodeLimiter, (req, res) => {
    const store = readPlatformStore();
    if (!store.settings.registrationOpen || !store.settings.parentSignupEnabled) {
      res.status(403).json({ error: 'Parent registration is currently paused by the administrator.' });
      return;
    }

    const configuredCode = getConfiguredParentCode();
    if (!configuredCode) {
      res.status(503).json({
        error: 'Parent access code is not configured on the server yet. Ask the owner to set PARENT_ACCESS_CODE in Settings → Secrets.',
      });
      return;
    }

    const submitted = String(req.body?.code ?? '').trim();
    if (!submitted || submitted.length > 128) {
      res.status(403).json({ error: 'Invalid access code.' });
      return;
    }

    if (!constantTimeCodeMatch(submitted, configuredCode)) {
      res.status(403).json({ error: 'Invalid access code.' });
      return;
    }

    pruneParentTokens();
    const token = crypto.randomBytes(24).toString('hex');
    parentSignupTokens.set(token, Date.now() + PARENT_TOKEN_TTL_MS);

    res.json({
      verified: true,
      parentRegistrationToken: token,
      expiresInSeconds: Math.round(PARENT_TOKEN_TTL_MS / 1000),
    });
  });

  app.post('/api/auth/register-profile', registerLimiter, (req, res) => {
    try {
      const uid = String(req.body?.uid || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const displayName = String(req.body?.displayName || '').trim().slice(0, 80);
      const requestedRole = String(req.body?.role || 'student').trim().toLowerCase();
      const gradeBand = String(req.body?.gradeBand || '9-10').trim();
      const language = sanitizeLanguage(req.body?.language);
      const parentRegistrationToken = String(req.body?.parentRegistrationToken || '').trim();

      if (!uid || !/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
        res.status(400).json({ error: 'Valid account UID is required.' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
        res.status(400).json({ error: 'Valid email address is required.' });
        return;
      }
      if (requestedRole === 'admin') {
        res.status(403).json({ error: 'Admin accounts cannot be self-registered.' });
        return;
      }

      const store = readPlatformStore();
      const existing = store.users[uid];

      if (existing) {
        // Existing user: NEVER allow role changes through frontend requests
        existing.lastSeenAt = new Date().toISOString();
        if (displayName) existing.displayName = displayName;
        if (['1-5', '6-8', '9-10', '11-12'].includes(gradeBand)) existing.gradeBand = gradeBand;
        existing.language = language;
        writePlatformStore(store);

        if (existing.status === 'suspended') {
          res.status(403).json({ error: 'This account has been suspended. Contact support for help.' });
          return;
        }
        res.json({ ok: true, user: existing, existing: true });
        return;
      }

      if (!store.settings.registrationOpen) {
        res.status(403).json({ error: 'New account registrations are temporarily paused.' });
        return;
      }

      let finalRole: RegisteredRole = 'student';
      let parentCodeVerified = false;

      if (requestedRole === 'parent') {
        if (!store.settings.parentSignupEnabled) {
          res.status(403).json({ error: 'Parent registration is currently paused by the administrator.' });
          return;
        }
        // Parents link to their child via a student-created 6-character link code from Student Settings
        // (and Firestore rules block all child data reads until the student explicitly approves the link).
        // If a server-wide PARENT_ACCESS_CODE token was also supplied and verified, record it.
        pruneParentTokens();
        if (parentRegistrationToken) {
          const expiry = parentSignupTokens.get(parentRegistrationToken);
          if (expiry && Date.now() <= expiry) {
            parentSignupTokens.delete(parentRegistrationToken);
            parentCodeVerified = true;
          }
        }
        finalRole = 'parent';
      } else if (requestedRole === 'teacher') {
        // Teacher signup is not exposed in the new Student/Parent flow
        finalRole = 'student';
      }

      const now = new Date().toISOString();
      const record = {
        uid,
        email,
        displayName: displayName || email.split('@')[0],
        role: finalRole,
        gradeBand: ['1-5', '6-8', '9-10', '11-12'].includes(gradeBand) ? gradeBand : '9-10',
        language,
        status: 'active' as const,
        parentCodeVerified,
        aiRequests: 0,
        spamFlags: 0,
        createdAt: now,
        lastSeenAt: now,
      };
      store.users[uid] = record;
      writePlatformStore(store);
      deps.appendExternalAudit('user_registered', email, `Registered as ${finalRole}`);

      res.status(201).json({ ok: true, user: record, existing: false });
    } catch (err) {
      console.error('Error in /api/auth/register-profile:', err);
      res.status(500).json({ error: 'Could not register account profile.' });
    }
  });

  app.get('/api/auth/profile-status', (req, res) => {
    const uid = String(req.query.uid || '').trim();
    if (!uid) {
      res.json({ found: false });
      return;
    }
    const store = readPlatformStore();
    const record = store.users[uid];
    if (!record) {
      res.json({ found: false });
      return;
    }
    res.json({
      found: true,
      role: record.role,
      status: record.status,
      gradeBand: record.gradeBand,
      language: record.language,
      parentCodeVerified: record.parentCodeVerified,
    });
  });

  // -------------------------------------------------------------------------
  // 2. Spam / Abuse Reporting
  // -------------------------------------------------------------------------
  app.post('/api/reports/spam', spamReportLimiter, (req, res) => {
    try {
      const reporterEmail = String(req.body?.reporterEmail || '').trim().toLowerCase().slice(0, 160);
      const rawCategory = String(req.body?.category || 'spam');
      const category = (['spam', 'inaccurate_ai', 'abuse', 'bug', 'other'].includes(rawCategory)
        ? rawCategory
        : 'other') as SpamReportRecord['category'];
      const target = String(req.body?.target || '').trim().slice(0, 120);
      const details = String(req.body?.details || '').trim().slice(0, 1500);

      if (details.length < 10) {
        res.status(400).json({ error: 'Please provide at least 10 characters describing the issue.' });
        return;
      }

      const store = readPlatformStore();
      const report: SpamReportRecord = {
        id: crypto.randomUUID(),
        reporterEmail: reporterEmail || 'anonymous',
        category,
        target: target || 'general',
        details,
        status: 'open',
        resolutionNote: null,
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      };
      store.reports.unshift(report);
      if (store.reports.length > 500) store.reports.length = 500;
      writePlatformStore(store);

      res.status(201).json({ ok: true, id: report.id });
    } catch (err) {
      console.error('Error in /api/reports/spam:', err);
      res.status(500).json({ error: 'Could not save report right now.' });
    }
  });

  // -------------------------------------------------------------------------
  // 3. FEATURE 1 — AI Learning Studio (10 content types)
  // -------------------------------------------------------------------------
  app.post('/api/studio/generate', studioLimiter, async (req, res) => {
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail : undefined;
    if (isUserSuspendedByEmail(userEmail)) {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const subject = String(req.body?.subject || '').trim().slice(0, 80);
    const topic = String(req.body?.topic || '').trim().slice(0, 160);
    const classLevel = String(req.body?.classLevel || 'Class 10 (SEE)').trim().slice(0, 40);
    const language = sanitizeLanguage(req.body?.language);
    const level = String(req.body?.level || 'Intermediate').trim().slice(0, 30);
    const contentType = String(req.body?.contentType || 'detailed_notes') as StudioContentType;

    if (!subject || !topic) {
      res.status(400).json({ error: 'Please enter both a subject and a chapter or topic.' });
      return;
    }
    if (!STUDIO_CONTENT_TYPES.includes(contentType)) {
      res.status(400).json({ error: 'Unsupported content type selected.' });
      return;
    }

    // Honest handling for Diagram & Educational Image generation when no image provider is enabled
    if (contentType === 'diagram_image') {
      const imageProviderEnabled = Boolean(process.env.GYANZY_IMAGE_PROVIDER?.trim());
      if (!imageProviderEnabled) {
        // Still generate a helpful real structured visual diagram spec (SVG mind/flowchart blueprint + labeled study guide)
        const fp = createRequestFingerprint('studio_diagram', [req.ip, subject, topic, classLevel, language]);
        if (!acquireInFlightLock(fp)) {
          res.status(409).json({ error: 'Already generating this diagram. Please wait for it to finish.' });
          return;
        }
        try {
          const { data, meta } = await generateStructuredJson<{
            title: string;
            summary: string;
            labels: { name: string; role: string }[];
            diagramNotes: string;
            flowchart: {
              nodes: { id: string; label: string; kind: 'start' | 'step' | 'decision' | 'end'; level: number }[];
              edges: { from: string; to: string; label?: string }[];
            };
          }>({
            label: 'studio/diagram-blueprint',
            systemInstruction: `You are Gyanzy Learning Studio, an expert visual educator. ${languageInstruction(language)} Produce a clean, accurate conceptual diagram blueprint (labeled SVG flowchart structure plus concise part-by-part explanations). Do not invent facts.`,
            prompt: `Create an educational diagram blueprint for ${classLevel} ${subject} on topic "${topic}" at ${level} level. Provide 5 to 8 key labeled parts with roles, concise visual reading notes, and a clean layered flowchart graph (levels 0..4, short readable node labels, connected edges).`,
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                summary: { type: 'string' },
                labels: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      role: { type: 'string' },
                    },
                    required: ['name', 'role'],
                  },
                },
                diagramNotes: { type: 'string' },
                flowchart: {
                  type: 'object',
                  properties: {
                    nodes: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          label: { type: 'string' },
                          kind: { type: 'string', enum: ['start', 'step', 'decision', 'end'] },
                          level: { type: 'integer' },
                        },
                        required: ['id', 'label', 'kind', 'level'],
                      },
                    },
                    edges: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          from: { type: 'string' },
                          to: { type: 'string' },
                          label: { type: 'string' },
                        },
                        required: ['from', 'to'],
                      },
                    },
                  },
                  required: ['nodes', 'edges'],
                },
              },
              required: ['title', 'summary', 'labels', 'diagramNotes', 'flowchart'],
            },
          });

          recordAiUsageEvent('/api/studio/generate', 'success', meta.failoversUsed, userEmail);
          res.json({
            contentType: 'diagram_image',
            subject,
            topic,
            classLevel,
            language,
            level,
            imageGenerationAvailable: false,
            imageFallbackNotice:
              'Raster AI image generation is not configured on this server yet. Below is a real interactive vector diagram blueprint generated for this topic.',
            ...data,
            meta,
          });
          return;
        } catch (err) {
          recordAiUsageEvent('/api/studio/generate', 'failure', 0, userEmail);
          const { status, message } = formatAiError(err);
          res.status(status).json({ error: message });
          return;
        } finally {
          releaseInFlightLock(fp);
        }
      }
    }

    const fp = createRequestFingerprint('studio', [req.ip, contentType, subject, topic, classLevel, language, level]);
    if (!acquireInFlightLock(fp)) {
      res.status(409).json({ error: 'This exact study item is already being generated. Please wait.' });
      return;
    }

    try {
      const baseSystem = `You are Gyanzy Learning Studio, a clear, accurate, syllabus-aware tutor for students in Nepal (Classes 1–12, BLE/SEE/NEB) and general learners. ${languageInstruction(language)} Level: ${level}. Class: ${classLevel}. Subject: ${subject}. Use clear mathematical notation (e.g., x², √x, a/b, Δ, →) and crisp formatting. Never claim official government/CDC/NEB affiliation. Avoid fluff.`;

      if (contentType === 'flashcards') {
        const { data, meta } = await generateStructuredJson<{
          title: string;
          summary: string;
          cards: { front: string; back: string; hint?: string; tag?: string }[];
        }>({
          label: 'studio/flashcards',
          systemInstruction: baseSystem,
          prompt: `Generate 8 high-value interactive study flashcards for ${classLevel} ${subject} — "${topic}". Each card must have a focused question/term on front, accurate concise answer on back, an optional short hint, and a short tag.`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    hint: { type: 'string' },
                    tag: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['title', 'summary', 'cards'],
          },
        });
        recordAiUsageEvent('/api/studio/generate', 'success', meta.failoversUsed, userEmail);
        res.json({ contentType, subject, topic, classLevel, language, level, ...data, meta });
        return;
      }

      if (contentType === 'flowchart') {
        const { data, meta } = await generateStructuredJson<{
          title: string;
          summary: string;
          nodes: { id: string; label: string; kind: 'start' | 'step' | 'decision' | 'end'; level: number; detail?: string }[];
          edges: { from: string; to: string; label?: string }[];
        }>({
          label: 'studio/flowchart',
          systemInstruction: baseSystem,
          prompt: `Create a clean, logical flowchart for ${classLevel} ${subject} — "${topic}".
Include 6 to 10 nodes with short clear labels (under 42 chars each), a brief detail explanation for each node, kind in [start, step, decision, end], and integer level starting at 0 increasing downward (0 to 5). Every edge must reference existing node ids and show logical direction (add short labels like "Yes"/"No" for decision branches).`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              nodes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    kind: { type: 'string', enum: ['start', 'step', 'decision', 'end'] },
                    level: { type: 'integer' },
                    detail: { type: 'string' },
                  },
                  required: ['id', 'label', 'kind', 'level'],
                },
              },
              edges: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    from: { type: 'string' },
                    to: { type: 'string' },
                    label: { type: 'string' },
                  },
                  required: ['from', 'to'],
                },
              },
            },
            required: ['title', 'summary', 'nodes', 'edges'],
          },
        });
        recordAiUsageEvent('/api/studio/generate', 'success', meta.failoversUsed, userEmail);
        res.json({ contentType, subject, topic, classLevel, language, level, ...data, meta });
        return;
      }

      if (contentType === 'mind_map') {
        const { data, meta } = await generateStructuredJson<{
          title: string;
          summary: string;
          root: {
            label: string;
            children: { label: string; summary?: string; children: { label: string }[] }[];
          };
        }>({
          label: 'studio/mind-map',
          systemInstruction: baseSystem,
          prompt: `Create a structured concept mind map for ${classLevel} ${subject} — "${topic}".
Provide 1 central root label (short), 4 to 6 major primary branches (with a 1-sentence summary each), and 2 to 4 concise leaf sub-topics under each branch.`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              root: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        label: { type: 'string' },
                        summary: { type: 'string' },
                        children: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: { label: { type: 'string' } },
                            required: ['label'],
                          },
                        },
                      },
                      required: ['label', 'children'],
                    },
                  },
                },
                required: ['label', 'children'],
              },
            },
            required: ['title', 'summary', 'root'],
          },
        });
        recordAiUsageEvent('/api/studio/generate', 'success', meta.failoversUsed, userEmail);
        res.json({ contentType, subject, topic, classLevel, language, level, ...data, meta });
        return;
      }

      const typePromptMap: Record<Exclude<StudioContentType, 'flashcards' | 'flowchart' | 'mind_map' | 'diagram_image'>, string> = {
        detailed_notes: `Write comprehensive, well-structured detailed study notes for ${classLevel} ${subject} — "${topic}". Include markdown headings (##), core theory, formulas/rules, worked examples, common mistakes, and a short summary.`,
        short_notes: `Write crisp, high-yield last-minute revision notes for ${classLevel} ${subject} — "${topic}". Use clean headings, bullet points, key formulas, and exam reminders.`,
        step_by_step: `Write a clear step-by-step conceptual explanation for ${classLevel} ${subject} — "${topic}". Break down WHY each step works, give one worked numerical/conceptual walkthrough, and include a quick check question.`,
        important_questions: `Create a curated set of 8–10 important exam practice questions for ${classLevel} ${subject} — "${topic}" grouped by Short Answer (2 marks), Medium Answer (3–4 marks), and Long/Analytical (5+ marks), each with concise model answer guidance.`,
        key_concepts: `List the essential key concepts, definitions, laws, and formulas for ${classLevel} ${subject} — "${topic}" in clear structured markdown with definitions, units/notation, and when to apply each.`,
        examples_summary: `Provide 3–4 realistic worked examples progressing from easy to exam level for ${classLevel} ${subject} — "${topic}", followed by a concise takeaway summary box.`,
      };

      const textType = contentType as Exclude<
        StudioContentType,
        'flashcards' | 'flowchart' | 'mind_map' | 'diagram_image'
      >;
      const promptBody = typePromptMap[textType];
      if (!promptBody) {
        res.status(400).json({ error: 'Unsupported Learning Studio format requested.' });
        return;
      }

      const { data, meta } = await generateStructuredJson<{
        title: string;
        summary: string;
        markdown: string;
        keyTakeaways: string[];
      }>({
        label: `studio/${textType}`,
        systemInstruction: baseSystem,
        prompt: `${promptBody}\nReturn a crisp title, 1–2 sentence summary, full formatted markdown content, and 3–5 key takeaways.`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            markdown: { type: 'string' },
            keyTakeaways: { type: 'array', items: { type: 'string' } },
          },
          required: ['title', 'summary', 'markdown', 'keyTakeaways'],
        },
      });

      recordAiUsageEvent('/api/studio/generate', 'success', meta.failoversUsed, userEmail);
      res.json({ contentType, subject, topic, classLevel, language, level, ...data, meta });
    } catch (err) {
      recordAiUsageEvent('/api/studio/generate', 'failure', 0, userEmail);
      const { status, message } = formatAiError(err);
      res.status(status).json({ error: message });
    } finally {
      releaseInFlightLock(fp);
    }
  });

  // -------------------------------------------------------------------------
  // 4. FEATURE 2 — AI Tutor (Real SSE Streaming Conversation)
  // -------------------------------------------------------------------------
  app.post('/api/tutor/chat', tutorLimiter, async (req, res) => {
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail : undefined;
    if (isUserSuspendedByEmail(userEmail)) {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = rawMessages
      .filter((m: unknown): m is { role: 'user' | 'assistant'; content: string } => {
        if (!m || typeof m !== 'object') return false;
        const rec = m as Record<string, unknown>;
        return (
          (rec.role === 'user' || rec.role === 'assistant') &&
          typeof rec.content === 'string' &&
          rec.content.trim().length > 0
        );
      })
      .slice(-16)
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({
        role: m.role,
        content: m.content.trim().slice(0, 4000),
      }));

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please send a valid message to start or continue the conversation.' });
      return;
    }

    const subject = String(req.body?.subject || 'General').trim().slice(0, 80);
    const classLevel = String(req.body?.classLevel || 'Class 10 (SEE)').trim().slice(0, 40);
    const chapter = String(req.body?.chapter || '').trim().slice(0, 120);
    const language = sanitizeLanguage(req.body?.language);
    const hintFirst = req.body?.hintFirst !== false;

    const systemInstruction = `You are Gyanzy AI Tutor, a calm, clear, supportive teacher helping students understand concepts deeply.
Context: Class ${classLevel} | Subject: ${subject}${chapter ? ` | Chapter/Topic: ${chapter}` : ''}.
Language: ${languageInstruction(language)}
Pedagogy: ${
      hintFirst
        ? 'HINT-FIRST MODE: Start with a gentle guiding hint and key concept/formula so the student can think first. Only give the full worked solution if the student explicitly asks for the full answer or follows up asking to reveal it.'
        : 'FULL EXPLANATION MODE: Provide a clear, structured, step-by-step explanation with examples and key takeaways.'
    }
Formatting: Use clean Markdown headings, bullet lists, numbered steps, and readable math notation (e.g., x², √, π, Δ, →, fractions like a/b). Keep answers well-paced and free of unnecessary emojis or filler.`;

    // Prepare SSE stream headers
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) abortController.abort();
    };
    res.on('close', onClose);

    const writeEvent = (event: string, payload: unknown) => {
      if (res.writableEnded || abortController.signal.aborted) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const meta = await streamTutorReply({
        label: 'tutor/chat',
        systemInstruction,
        messages,
        callbacks: {
          signal: abortController.signal,
          onDelta: (delta) => writeEvent('delta', { text: delta }),
        },
      });

      if (!abortController.signal.aborted) {
        recordAiUsageEvent('/api/tutor/chat', 'success', meta.failoversUsed, userEmail);
        writeEvent('done', { meta });
      }
    } catch (err) {
      recordAiUsageEvent('/api/tutor/chat', 'failure', 0, userEmail);
      const { message } = formatAiError(err);
      writeEvent('error', { error: message });
    } finally {
      res.off('close', onClose);
      if (!res.writableEnded) res.end();
    }
  });

  // -------------------------------------------------------------------------
  // 5. FEATURE 3 — AI Mock Test (Generate + Real Automatic/AI Evaluation)
  // -------------------------------------------------------------------------
  app.post('/api/mock/generate', mockLimiter, async (req, res) => {
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail : undefined;
    if (isUserSuspendedByEmail(userEmail)) {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const subject = String(req.body?.subject || '').trim().slice(0, 80);
    const topic = String(req.body?.topic || '').trim().slice(0, 160);
    const classLevel = String(req.body?.classLevel || 'Class 10 (SEE)').trim().slice(0, 40);
    const difficulty = String(req.body?.difficulty || 'Medium').trim().slice(0, 30);
    const language = sanitizeLanguage(req.body?.language);
    const count = Math.max(3, Math.min(20, Math.round(Number(req.body?.questionCount) || 5)));

    const allowedFormats = ['mcq', 'true_false', 'short_answer', 'long_answer'] as const;
    const rawFormats = Array.isArray(req.body?.formats) ? req.body.formats : ['mcq'];
    const formats = rawFormats.filter((f: unknown): f is (typeof allowedFormats)[number] =>
      allowedFormats.includes(f as (typeof allowedFormats)[number]),
    );
    const activeFormats = formats.length > 0 ? formats : (['mcq'] as const);

    if (!subject || !topic) {
      res.status(400).json({ error: 'Please specify a subject and chapter or topic.' });
      return;
    }

    const fp = createRequestFingerprint('mock_gen', [
      req.ip,
      subject,
      topic,
      classLevel,
      difficulty,
      count,
      activeFormats.join(','),
      language,
    ]);
    if (!acquireInFlightLock(fp)) {
      res.status(409).json({ error: 'A matching mock test is already generating. Please wait.' });
      return;
    }

    try {
      const { data, meta } = await generateStructuredJson<{
        title: string;
        instructions: string;
        durationMinutes: number;
        questions: {
          id: string;
          type: 'mcq' | 'true_false' | 'short_answer' | 'long_answer';
          prompt: string;
          subtopic: string;
          marks: number;
          options?: string[];
          correctIndex?: number;
          correctBoolean?: boolean;
          expectedKeyPoints?: string[];
          explanation: string;
        }[];
      }>({
        label: 'mock/generate',
        systemInstruction: `You are an expert exam setter for Gyanzy. ${languageInstruction(language)} Create fair, unambiguous, accurate questions with correct answers and concise explanations. Do not fabricate curriculum endorsements.`,
        prompt: `Create a mock test with exactly ${count} questions.
Class: ${classLevel} | Subject: ${subject} | Chapter/Topic: ${topic} | Difficulty: ${difficulty}.
Allowed question types (distribute cleanly across these): ${activeFormats.join(', ')}.
Rules:
- For "mcq": provide 4 distinct options, zero-based integer correctIndex (0..3), marks: 1.
- For "true_false": provide boolean correctBoolean, options: ["True", "False"], marks: 1.
- For "short_answer": provide 2–3 concise expectedKeyPoints, marks: 2 or 3.
- For "long_answer": provide 3–5 expectedKeyPoints, marks: 5.
- Every question MUST include a short "subtopic" label (for weak-topic analysis) and a clear "explanation".`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            instructions: { type: 'string' },
            durationMinutes: { type: 'integer' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: { type: 'string', enum: ['mcq', 'true_false', 'short_answer', 'long_answer'] },
                  prompt: { type: 'string' },
                  subtopic: { type: 'string' },
                  marks: { type: 'number' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  correctBoolean: { type: 'boolean' },
                  expectedKeyPoints: { type: 'array', items: { type: 'string' } },
                  explanation: { type: 'string' },
                },
                required: ['id', 'type', 'prompt', 'subtopic', 'marks', 'explanation'],
              },
            },
          },
          required: ['title', 'instructions', 'durationMinutes', 'questions'],
        },
        timeoutMs: 60_000,
      });

      const normalizedQuestions = data.questions.slice(0, count).map((q, idx) => ({
        ...q,
        id: q.id || `q_${idx + 1}`,
        marks: Math.max(1, Math.min(10, Number(q.marks) || 1)),
      }));

      recordAiUsageEvent('/api/mock/generate', 'success', meta.failoversUsed, userEmail);
      res.json({
        id: `mock_${Date.now()}`,
        subject,
        topic,
        classLevel,
        difficulty,
        language,
        title: data.title,
        instructions: data.instructions,
        durationMinutes: Math.max(5, Math.min(180, Number(data.durationMinutes) || Math.max(5, count * 2))),
        questions: normalizedQuestions,
        meta,
      });
    } catch (err) {
      recordAiUsageEvent('/api/mock/generate', 'failure', 0, userEmail);
      const { status, message } = formatAiError(err);
      res.status(status).json({ error: message });
    } finally {
      releaseInFlightLock(fp);
    }
  });

  app.post('/api/mock/evaluate', mockLimiter, async (req, res) => {
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail : undefined;
    if (isUserSuspendedByEmail(userEmail)) {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const questions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? (req.body.answers as Record<string, unknown>) : {};
    const subject = String(req.body?.subject || 'General').slice(0, 80);
    const classLevel = String(req.body?.classLevel || 'Class 10').slice(0, 40);

    if (questions.length === 0) {
      res.status(400).json({ error: 'No test questions supplied for evaluation.' });
      return;
    }

    interface EvalResultRow {
      id: string;
      type: string;
      subtopic: string;
      marksAwarded: number;
      maxMarks: number;
      isCorrect: boolean;
      feedback: string;
      explanation: string;
      studentAnswer: string;
    }

    const results: EvalResultRow[] = [];
    const openEndedToGrade: {
      id: string;
      prompt: string;
      maxMarks: number;
      expectedKeyPoints: string[];
      studentAnswer: string;
      explanation: string;
      subtopic: string;
      type: string;
    }[] = [];

    for (const q of questions) {
      const id = String(q.id || '');
      const type = String(q.type || 'mcq');
      const maxMarks = Math.max(1, Math.min(10, Number(q.marks) || 1));
      const subtopic = String(q.subtopic || 'Core concept').slice(0, 80);
      const explanation = String(q.explanation || '');
      const rawAns = answers[id];

      if (type === 'mcq') {
        const picked = typeof rawAns === 'number' ? rawAns : -1;
        const correctIdx = typeof q.correctIndex === 'number' ? q.correctIndex : -2;
        const ok = picked === correctIdx;
        const options = Array.isArray(q.options) ? q.options : [];
        results.push({
          id,
          type,
          subtopic,
          marksAwarded: ok ? maxMarks : 0,
          maxMarks,
          isCorrect: ok,
          feedback: ok
            ? 'Correct choice.'
            : picked < 0
              ? 'Not answered.'
              : `Incorrect. Correct option: ${options[correctIdx] ?? 'See explanation'}.`,
          explanation,
          studentAnswer: picked >= 0 ? String(options[picked] ?? picked) : '(Unanswered)',
        });
      } else if (type === 'true_false') {
        const picked = rawAns === true || rawAns === 'true' ? true : rawAns === false || rawAns === 'false' ? false : null;
        const expected = Boolean(q.correctBoolean);
        const ok = picked !== null && picked === expected;
        results.push({
          id,
          type,
          subtopic,
          marksAwarded: ok ? maxMarks : 0,
          maxMarks,
          isCorrect: ok,
          feedback: ok ? 'Correct.' : picked === null ? 'Not answered.' : `Incorrect. Correct answer: ${expected ? 'True' : 'False'}.`,
          explanation,
          studentAnswer: picked === null ? '(Unanswered)' : picked ? 'True' : 'False',
        });
      } else {
        const textAns = String(rawAns || '').trim().slice(0, 3000);
        if (!textAns) {
          results.push({
            id,
            type,
            subtopic,
            marksAwarded: 0,
            maxMarks,
            isCorrect: false,
            feedback: 'No written answer provided.',
            explanation,
            studentAnswer: '(Unanswered)',
          });
        } else {
          openEndedToGrade.push({
            id,
            prompt: String(q.prompt || '').slice(0, 1000),
            maxMarks,
            expectedKeyPoints: Array.isArray(q.expectedKeyPoints) ? q.expectedKeyPoints.map(String) : [],
            studentAnswer: textAns,
            explanation,
            subtopic,
            type,
          });
        }
      }
    }

    let metaInfo: { provider: string; model: string; latencyMs: number; failoversUsed: number } = {
      provider: 'deterministic-scorer',
      model: 'server-auto',
      latencyMs: 1,
      failoversUsed: 0,
    };

    if (openEndedToGrade.length > 0) {
      try {
        const { data, meta } = await generateStructuredJson<{
          grades: { id: string; marksAwarded: number; feedback: string }[];
        }>({
          label: 'mock/evaluate',
          systemInstruction: `You are a fair, strict, constructive examiner grading written answers for ${classLevel} ${subject}. Award marks strictly between 0 and maxMarks based on conceptual accuracy and expected key points. Never award marks for blank, irrelevant, or wrong answers.`,
          prompt: `Evaluate each student answer honestly:\n${JSON.stringify(
            openEndedToGrade.map((item) => ({
              id: item.id,
              question: item.prompt,
              maxMarks: item.maxMarks,
              expectedKeyPoints: item.expectedKeyPoints,
              studentAnswer: item.studentAnswer,
            })),
          )}`,
          schema: {
            type: 'object',
            properties: {
              grades: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    marksAwarded: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['id', 'marksAwarded', 'feedback'],
                },
              },
            },
            required: ['grades'],
          },
          timeoutMs: 55_000,
        });

        metaInfo = meta;
        recordAiUsageEvent('/api/mock/evaluate', 'success', meta.failoversUsed, userEmail);

        const gradeMap = new Map(data.grades.map((g) => [g.id, g]));
        for (const item of openEndedToGrade) {
          const g = gradeMap.get(item.id);
          if (!g) {
            throw new Error(`Evaluation incomplete for question ${item.id}.`);
          }
          const clamped = Math.max(0, Math.min(item.maxMarks, Math.round(Number(g.marksAwarded) * 2) / 2));
          results.push({
            id: item.id,
            type: item.type,
            subtopic: item.subtopic,
            marksAwarded: clamped,
            maxMarks: item.maxMarks,
            isCorrect: clamped >= item.maxMarks * 0.7,
            feedback: g.feedback,
            explanation: item.explanation,
            studentAnswer: item.studentAnswer,
          });
        }
      } catch (err) {
        recordAiUsageEvent('/api/mock/evaluate', 'failure', 0, userEmail);
        const { status, message } = formatAiError(err);
        // CRITICAL: Never fabricate marks if AI evaluation fails!
        res.status(status).json({
          error: `Written answer grading could not complete: ${message} Your answers were not lost — please retry submitting.`,
        });
        return;
      }
    }

    // Restore original question order
    const orderMap = new Map(questions.map((q: { id?: string }, idx: number) => [String(q.id || ''), idx]));
    results.sort((a, b) => Number(orderMap.get(a.id) ?? 0) - Number(orderMap.get(b.id) ?? 0));

    const totalAwarded = results.reduce((sum, r) => sum + r.marksAwarded, 0);
    const totalMax = results.reduce((sum, r) => sum + r.maxMarks, 0);
    const percentage = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0;

    // Identify weak topics honestly from actual performance
    const topicBuckets = new Map<string, { earned: number; max: number }>();
    for (const r of results) {
      const bucket = topicBuckets.get(r.subtopic) || { earned: 0, max: 0 };
      bucket.earned += r.marksAwarded;
      bucket.max += r.maxMarks;
      topicBuckets.set(r.subtopic, bucket);
    }
    const weakTopics = Array.from(topicBuckets.entries())
      .map(([subtopic, stats]) => ({
        subtopic,
        percent: stats.max > 0 ? Math.round((stats.earned / stats.max) * 100) : 0,
      }))
      .filter((t) => t.percent < 70)
      .sort((a, b) => a.percent - b.percent);

    res.json({
      evaluatedAt: new Date().toISOString(),
      totalAwarded,
      totalMax,
      percentage,
      weakTopics,
      results,
      meta: metaInfo,
    });
  });

  // -------------------------------------------------------------------------
  // 6. Upgraded Admin Endpoints (strictly server-verified & real data only)
  // -------------------------------------------------------------------------
  app.get('/api/admin/overview', deps.requireAdminAuth, (_req, res) => {
    const platform = readPlatformStore();
    const paymentsStore = deps.readPaymentsStore();
    const contacts = deps.getContactsCount();
    const aiPool = getAiPoolTelemetry();

    const registeredUsers = Object.values(platform.users);
    const studentCount = registeredUsers.filter((u) => u.role === 'student').length;
    const parentCount = registeredUsers.filter((u) => u.role === 'parent').length;
    const suspendedCount = registeredUsers.filter((u) => u.status === 'suspended').length;
    const openReports = platform.reports.filter((r) => r.status === 'open').length;

    const pendingPayments = paymentsStore.payment_submissions.filter((p) => p.status === 'pending').length;
    const approvedPayments = paymentsStore.payment_submissions.filter((p) => p.status === 'approved');
    const verifiedRevenueNpr = approvedPayments.reduce((s, p) => s + (Number(p.amount_npr) || 0), 0);
    const activeProUsers = Object.values(paymentsStore.users).filter((u) => u.is_pro).length;

    res.json({
      users: {
        totalRegistered: registeredUsers.length,
        students: studentCount,
        parents: parentCount,
        suspended: suspendedCount,
        activePro: activeProUsers,
      },
      payments: {
        pending: pendingPayments,
        approved: approvedPayments.length,
        verifiedRevenueNpr,
      },
      moderation: {
        openReports,
        totalReports: platform.reports.length,
        openContacts: contacts.open,
        totalContacts: contacts.total,
      },
      ai: {
        pool: aiPool,
        usage: platform.aiUsage,
        recentErrorsCount: getRecentAiErrors().length,
      },
      config: {
        parentCodeConfigured: getConfiguredParentCode().length > 0,
        registrationOpen: platform.settings.registrationOpen,
        parentSignupEnabled: platform.settings.parentSignupEnabled,
      },
      auditLogCount: paymentsStore.audit_logs.length,
    });
  });

  app.get('/api/admin/directory', deps.requireAdminAuth, (_req, res) => {
    const platform = readPlatformStore();
    const paymentsStore = deps.readPaymentsStore();

    const byEmail = new Map<
      string,
      {
        uid: string;
        email: string;
        displayName: string;
        role: RegisteredRole | 'billing_only';
        gradeBand: string;
        status: 'active' | 'suspended';
        parentCodeVerified: boolean;
        aiRequests: number;
        isPro: boolean;
        proPlan: string | null;
        totalPaidNpr: number;
        createdAt: string;
        lastSeenAt: string;
      }
    >();

    for (const u of Object.values(platform.users)) {
      const ent = paymentsStore.users[u.email];
      byEmail.set(u.email, {
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        gradeBand: u.gradeBand,
        status: u.status,
        parentCodeVerified: u.parentCodeVerified,
        aiRequests: u.aiRequests || 0,
        isPro: Boolean(ent?.is_pro),
        proPlan: ent?.pro_plan ?? null,
        totalPaidNpr: 0,
        createdAt: u.createdAt,
        lastSeenAt: u.lastSeenAt,
      });
    }

    for (const sub of paymentsStore.payment_submissions) {
      const row = byEmail.get(sub.user_email) || {
        uid: '',
        email: sub.user_email,
        displayName: sub.user_email.split('@')[0],
        role: 'billing_only' as const,
        gradeBand: '—',
        status: 'active' as const,
        parentCodeVerified: false,
        aiRequests: 0,
        isPro: Boolean(paymentsStore.users[sub.user_email]?.is_pro),
        proPlan: paymentsStore.users[sub.user_email]?.pro_plan ?? null,
        totalPaidNpr: 0,
        createdAt: sub.created_at,
        lastSeenAt: sub.created_at,
      };
      if (sub.status === 'approved') {
        row.totalPaidNpr += Number(sub.amount_npr) || 0;
      }
      byEmail.set(sub.user_email, row);
    }

    const users = Array.from(byEmail.values()).sort((a, b) =>
      (b.lastSeenAt || b.createdAt).localeCompare(a.lastSeenAt || a.createdAt),
    );
    res.json({ users });
  });

  app.post('/api/admin/users/:uid/status', deps.requireAdminAuth, (req, res) => {
    const uid = String(req.params.uid || '').trim();
    const nextStatus = req.body?.status === 'suspended' ? 'suspended' : 'active';
    const store = readPlatformStore();
    const target = store.users[uid];
    if (!target) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }
    target.status = nextStatus;
    target.lastSeenAt = new Date().toISOString();
    writePlatformStore(store);
    deps.appendExternalAudit(
      nextStatus === 'suspended' ? 'user_suspended' : 'user_reactivated',
      target.email,
      `Admin changed status to ${nextStatus}`,
    );
    res.json({ ok: true, user: target });
  });

  app.get('/api/admin/reports', deps.requireAdminAuth, (_req, res) => {
    const store = readPlatformStore();
    res.json({ reports: store.reports });
  });

  app.post('/api/admin/reports/:id/resolve', deps.requireAdminAuth, (req, res) => {
    const id = String(req.params.id || '');
    const status = req.body?.status === 'dismissed' ? 'dismissed' : 'resolved';
    const note = String(req.body?.note || '').trim().slice(0, 200);
    const store = readPlatformStore();
    const report = store.reports.find((r) => r.id === id);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    report.status = status;
    report.resolutionNote = note || (status === 'dismissed' ? 'Dismissed' : 'Resolved');
    report.resolvedAt = new Date().toISOString();
    writePlatformStore(store);
    deps.appendExternalAudit('report_updated', report.target, `Marked ${status}: ${report.resolutionNote}`);
    res.json({ ok: true, report });
  });

  app.get('/api/admin/ai-logs', deps.requireAdminAuth, (_req, res) => {
    const platform = readPlatformStore();
    res.json({
      pool: getAiPoolTelemetry(),
      usage: platform.aiUsage,
      errors: getRecentAiErrors(),
    });
  });

  app.get('/api/admin/settings', deps.requireAdminAuth, (_req, res) => {
    const platform = readPlatformStore();
    res.json({
      settings: platform.settings,
      parentCodeConfigured: getConfiguredParentCode().length > 0,
    });
  });

  app.put('/api/admin/settings', deps.requireAdminAuth, (req, res) => {
    const store = readPlatformStore();
    if (typeof req.body?.registrationOpen === 'boolean') {
      store.settings.registrationOpen = req.body.registrationOpen;
    }
    if (typeof req.body?.parentSignupEnabled === 'boolean') {
      store.settings.parentSignupEnabled = req.body.parentSignupEnabled;
    }
    if (typeof req.body?.maintenanceBanner === 'string') {
      store.settings.maintenanceBanner = req.body.maintenanceBanner.trim().slice(0, 240);
    }
    if (req.body?.aiRequestsPerMinute !== undefined) {
      const n = Math.round(Number(req.body.aiRequestsPerMinute));
      if (Number.isFinite(n) && n >= 5 && n <= 120) {
        store.settings.aiRequestsPerMinute = n;
      }
    }
    writePlatformStore(store);
    deps.appendExternalAudit('settings_updated', 'platform', 'Updated admin platform settings');
    res.json({ ok: true, settings: store.settings });
  });
}
