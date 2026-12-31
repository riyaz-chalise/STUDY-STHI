import type express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { dispatchNotificationEvent } from './notificationService';

export type CommunityCategory =
  | 'discussion'
  | 'ask'
  | 'tips'
  | 'resource'
  | 'group'
  | 'project';

export type EventStatus =
  | 'draft'
  | 'upcoming'
  | 'registration_open'
  | 'registration_closed'
  | 'ongoing'
  | 'completed'
  | 'cancelled';

export type CertificateType =
  | 'participation'
  | 'completion'
  | 'achievement'
  | 'special_recognition';

export interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  hidden?: boolean;
}

export interface CommunityPost {
  id: string;
  category: CommunityCategory;
  title: string;
  body: string;
  subjectTag: string;
  resourceUrl?: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  hidden?: boolean;
  moderationNote?: string;
  reactions: Record<string, string[]>; // emoji/key -> actorKeys[]
  comments: CommunityComment[];
}

export interface CommunityReport {
  id: string;
  targetType: 'post' | 'comment';
  postId: string;
  commentId?: string;
  reason: string;
  reporterKey: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  category: 'update' | 'event' | 'resource' | 'opportunity' | 'results' | 'guidelines';
  eventId?: string;
  publishedBy: string;
  publishedAt: string;
}

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  category: 'learning_week' | 'innovation' | 'challenge' | 'quiz' | 'exhibition' | 'build' | 'reading' | 'other';
  coverNote: string;
  organizerName: string;
  eligibility: string;
  rules: string;
  participationInstructions: string;
  submissionRequirements: string;
  registrationOpenAt: string;
  registrationCloseAt: string;
  startsAt: string;
  endsAt: string;
  certificateEnabled: boolean;
  certificateType: CertificateType;
  resultsSummary: string;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  studentKey: string;
  displayName: string;
  certificateName: string;
  gradeBand: string;
  notes: string;
  registeredAt: string;
  participationVerified: boolean;
  verifiedAt?: string;
  verifiedNote?: string;
  submission?: {
    title: string;
    summary: string;
    link?: string;
    submittedAt: string;
    reviewStatus: 'pending' | 'approved' | 'needs_revision';
    reviewNote?: string;
  };
}

export interface CertificateRecord {
  certId: string;
  eventId: string;
  eventTitle: string;
  registrationId?: string;
  studentKey: string;
  recipientName: string;
  certificateType: CertificateType;
  achievementNote: string;
  issuerName: string;
  issuerTitle: string;
  issuerOrg: string;
  issuedAt: string;
  status: 'valid' | 'revoked';
  revokedAt?: string;
  revokedReason?: string;
  correctionHistory: { updatedAt: string; note: string }[];
}

export interface StudentPublicIdentity {
  displayName: string;
  interests: string[];
  visibility: 'public' | 'community' | 'private';
  bio: string;
  updatedAt: string;
}

export interface CommunityAuditEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface DraftEventTemplate {
  templateKey: string;
  title: string;
  category: EventRecord['category'];
  description: string;
  eligibility: string;
  participationInstructions: string;
  rules: string;
  submissionRequirements: string;
  certificateType: CertificateType;
}

export const EVENT_2027_DRAFT_TEMPLATES: DraftEventTemplate[] = [
  {
    templateKey: 'learning-week-2027',
    title: 'Study Sathi Learning Week 2027',
    category: 'learning_week',
    description: 'Concept draft: a welcoming week of daily curiosity prompts, short quizzes, creative explanations, and peer knowledge sharing.',
    eligibility: 'Set actual grade/age eligibility before publishing.',
    participationInstructions: 'Confirm daily activities and participation verification steps before opening registration.',
    rules: 'Original work only; respectful, supportive feedback; no spam or personal contact sharing.',
    submissionRequirements: 'Define the required reflections or completed activities before publishing.',
    certificateType: 'participation',
  },
  {
    templateKey: 'innovation-challenge-2027',
    title: 'Student Innovation Challenge 2027',
    category: 'innovation',
    description: 'Concept draft: learners share original ideas, science models, or practical prototypes solving everyday problems.',
    eligibility: 'Set actual age/grade rules and guardian consent policy for minors before publishing.',
    participationInstructions: 'Explain how students document their idea or prototype safely.',
    rules: 'No copied projects; credit references clearly; do not include personal contact details in submissions.',
    submissionRequirements: 'Short title, problem description, how it works, and optional safe reference link.',
    certificateType: 'achievement',
  },
  {
    templateKey: '7-day-challenge',
    title: '7-Day Learning Challenge',
    category: 'challenge',
    description: 'Concept draft: complete one small, calm learning reflection or practice task each day at your own pace.',
    eligibility: 'Open to learners who meet organizer-confirmed guidelines.',
    participationInstructions: 'Confirm how daily completion will be verified before launching.',
    rules: 'Supportive participation; no shaming or pressure if someone catches up later.',
    submissionRequirements: 'Brief summary of the 7 completed learning moments.',
    certificateType: 'completion',
  },
  {
    templateKey: 'national-quiz-2027',
    title: 'National Student Quiz 2027',
    category: 'quiz',
    description: 'Concept draft: a structured educational quiz celebrating curiosity and understanding across core subjects.',
    eligibility: 'Confirm grade groups, dates, and official organizer details before publishing.',
    participationInstructions: 'Document fair-play rules, timing, and scoring transparency.',
    rules: 'Individual effort; respect all participants; no external plagiarism.',
    submissionRequirements: 'Verified quiz participation record.',
    certificateType: 'participation',
  },
  {
    templateKey: 'creative-exhibition-2027',
    title: 'Creative Learning Exhibition 2027',
    category: 'exhibition',
    description: 'Concept draft: showcase educational art, diagrams, visual explainers, and creative projects.',
    eligibility: 'Confirm eligible participants and adult review process for minors.',
    participationInstructions: 'List safe submission formats and review timeline.',
    rules: 'Original student work; age-appropriate educational themes only.',
    submissionRequirements: 'Project title, concept explanation, and optional link.',
    certificateType: 'special_recognition',
  },
  {
    templateKey: 'build-something-week-2027',
    title: 'Build Something Week 2027',
    category: 'build',
    description: 'Concept draft: create a helpful mini-project, study tool, or experiment and explain how it works.',
    eligibility: 'Confirm eligible participants before publishing.',
    participationInstructions: 'Outline project scoping tips and mentor/reviewer oversight.',
    rules: 'Safe, respectful, original builds only.',
    submissionRequirements: 'Build title, explanation of what you learned, and optional demo link.',
    certificateType: 'completion',
  },
  {
    templateKey: 'reading-knowledge-2027',
    title: 'Reading and Knowledge Challenge 2027',
    category: 'reading',
    description: 'Concept draft: explore a book, chapter, or science topic and share honest takeaways with peers.',
    eligibility: 'Confirm grade levels and reading window before publishing.',
    participationInstructions: 'Share how participants submit short topic reflections.',
    rules: 'Respectful discussion; cite sources when sharing facts.',
    submissionRequirements: 'Short summary and key question or lesson learned.',
    certificateType: 'completion',
  },
];

const DEFAULT_GUIDELINES = [
  'Welcome everyone kindly — every student learns at a different pace.',
  'Ask questions freely. Making mistakes is a healthy part of learning.',
  'Do not share phone numbers, home addresses, private emails, or school IDs publicly.',
  'Give original, helpful explanations instead of copying homework answers.',
  'No bullying, shaming, spam, misleading links, or inappropriate content.',
  'Use the Report or Block button anytime something feels unsafe or disrespectful.',
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const POSTS_FILE = path.join(DATA_DIR, 'community_posts.json');
const REPORTS_FILE = path.join(DATA_DIR, 'community_reports.json');
const BLOCKS_FILE = path.join(DATA_DIR, 'community_blocks.json');
const ANNOUNCEMENTS_FILE = path.join(DATA_DIR, 'announcements.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events_2027.json');
const REGS_FILE = path.join(DATA_DIR, 'event_registrations.json');
const CERTS_FILE = path.join(DATA_DIR, 'certificates.json');
const IDENTITIES_FILE = path.join(DATA_DIR, 'student_profiles.json');
const GUIDELINES_FILE = path.join(DATA_DIR, 'community_guidelines.json');
const AUDIT_FILE = path.join(DATA_DIR, 'community_audit.json');

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson<T>(file: string, fallback: T): T {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file: string, data: unknown) {
  ensureDir();
  const tmp = `${file}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function appendAudit(action: string, targetType: string, targetId: string, summary: string) {
  const logs = readJson<CommunityAuditEntry[]>(AUDIT_FILE, []);
  logs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    action,
    targetType,
    targetId,
    summary: summary.slice(0, 240),
    createdAt: new Date().toISOString(),
  });
  writeJsonAtomic(AUDIT_FILE, logs.slice(0, 500));
}

function cleanText(val: unknown, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function cleanSafeUrl(val: unknown): string | undefined {
  const raw = String(val ?? '').trim();
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 300);
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function getActorKey(req: express.Request): { key: string; authorId: string; isAuthenticatedHint: boolean } {
  const rawId = cleanText(req.headers['x-student-uid'] || req.body?.studentKey || req.query?.studentKey, 80);
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (safeId.length >= 4) {
    const hash = crypto.createHash('sha256').update(safeId).digest('hex').slice(0, 12);
    return { key: `uid:${safeId}`, authorId: `u_${hash}`, isAuthenticatedHint: true };
  }
  const ip = cleanText(req.ip || 'local', 64);
  const hash = crypto.createHash('sha256').update(`guest:${ip}`).digest('hex').slice(0, 12);
  return { key: `ip:${hash}`, authorId: `g_${hash}`, isAuthenticatedHint: false };
}

function containsPiiWarning(text: string): boolean {
  // Light defensive check to nudge/prevent accidental public email or phone leakage
  const emailLike = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const phoneLike = /(?:\+?\d[\d\s\-()]{7,}\d)/;
  return emailLike.test(text) || phoneLike.test(text);
}

const VALID_CATEGORIES = new Set<CommunityCategory>([
  'discussion',
  'ask',
  'tips',
  'resource',
  'group',
  'project',
]);

const VALID_EVENT_STATUSES = new Set<EventStatus>([
  'draft',
  'upcoming',
  'registration_open',
  'registration_closed',
  'ongoing',
  'completed',
  'cancelled',
]);

const VALID_CERT_TYPES = new Set<CertificateType>([
  'participation',
  'completion',
  'achievement',
  'special_recognition',
]);

const ALLOWED_REACTIONS = new Set(['helpful', 'support', 'curious', 'celebrate']);

const postCooldowns = new Map<string, number>();
function checkCooldown(bucket: string, minGapMs: number): boolean {
  const now = Date.now();
  const prev = postCooldowns.get(bucket) || 0;
  if (now - prev < minGapMs) return false;
  postCooldowns.set(bucket, now);
  return true;
}

function getBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[a-zA-Z0-9.:-]+$/i.test(configured)) return configured;
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim() === 'http' ? 'http' : 'https';
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(host) ? host : 'localhost:3000'}`;
}

export function registerCommunityRoutes(
  app: express.Express,
  requireAdminAuth: express.RequestHandler,
) {
  // ── Community Guidelines (Public read, Admin edit) ──
  app.get('/api/community/guidelines', (_req, res) => {
    const guidelines = readJson<string[]>(GUIDELINES_FILE, DEFAULT_GUIDELINES);
    res.json({ guidelines });
  });

  app.put('/api/admin/community/guidelines', requireAdminAuth, (req, res) => {
    const raw = req.body?.guidelines;
    if (!Array.isArray(raw)) {
      res.status(400).json({ error: 'Provide guidelines as a list of rules.' });
      return;
    }
    const clean = raw.map((x) => cleanText(x, 240)).filter(Boolean).slice(0, 20);
    if (clean.length === 0) {
      res.status(400).json({ error: 'At least one guideline is required.' });
      return;
    }
    writeJsonAtomic(GUIDELINES_FILE, clean);
    appendAudit('guidelines.update', 'guidelines', 'global', `Updated ${clean.length} community guidelines.`);
    res.json({ guidelines: clean });
  });

  // ── Official Community Announcements ──
  app.get('/api/announcements', (_req, res) => {
    const list = readJson<AnnouncementRecord[]>(ANNOUNCEMENTS_FILE, []);
    res.json({ announcements: list });
  });

  app.post('/api/admin/announcements', requireAdminAuth, (req, res) => {
    const title = cleanText(req.body?.title, 120);
    const body = cleanText(req.body?.body, 2000);
    const categoryRaw = cleanText(req.body?.category, 30) as AnnouncementRecord['category'];
    const category: AnnouncementRecord['category'] = ['update', 'event', 'resource', 'opportunity', 'results', 'guidelines'].includes(categoryRaw)
      ? categoryRaw
      : 'update';
    const eventId = cleanText(req.body?.eventId, 80) || undefined;
    const publishedBy = cleanText(req.body?.publishedBy || 'Study Sathi Team', 80);

    if (title.length < 3 || body.length < 10) {
      res.status(400).json({ error: 'Please include a clear title and message.' });
      return;
    }

    const record: AnnouncementRecord = {
      id: `ann_${crypto.randomBytes(5).toString('hex')}`,
      title,
      body,
      category,
      ...(eventId ? { eventId } : {}),
      publishedBy,
      publishedAt: new Date().toISOString(),
    };
    const list = readJson<AnnouncementRecord[]>(ANNOUNCEMENTS_FILE, []);
    list.unshift(record);
    writeJsonAtomic(ANNOUNCEMENTS_FILE, list.slice(0, 200));
    appendAudit('announcement.publish', 'announcement', record.id, `Published announcement: ${title}`);
    void dispatchNotificationEvent({
      eventType: 'community.announcement',
      idempotencyKey: `announcement:${record.id}`,
      skipAdmin: true,
      skipStudent: true,
      title,
      bodyLines: [body.slice(0, 200)],
      ctaPath: '/community',
    });
    res.status(201).json({ announcement: record });
  });

  app.delete('/api/admin/announcements/:id', requireAdminAuth, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const list = readJson<AnnouncementRecord[]>(ANNOUNCEMENTS_FILE, []);
    const next = list.filter((a) => a.id !== id);
    if (next.length === list.length) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    writeJsonAtomic(ANNOUNCEMENTS_FILE, next);
    appendAudit('announcement.delete', 'announcement', id, 'Removed announcement.');
    res.json({ ok: true });
  });

  // ── Student Community Posts, Comments, Reactions, Reports & Blocks ──
  app.get('/api/community/posts', (req, res) => {
    const actor = getActorKey(req);
    const category = cleanText(req.query.category, 30);
    const q = cleanText(req.query.q, 80).toLowerCase();
    const blocks = readJson<Record<string, string[]>>(BLOCKS_FILE, {});
    const blockedAuthors = new Set(blocks[actor.key] || []);

    const posts = readJson<CommunityPost[]>(POSTS_FILE, [])
      .filter((p) => !p.hidden && !blockedAuthors.has(p.authorId))
      .filter((p) => (!category || category === 'all' ? true : p.category === category))
      .filter((p) =>
        !q
          ? true
          : p.title.toLowerCase().includes(q) ||
            p.body.toLowerCase().includes(q) ||
            p.subjectTag.toLowerCase().includes(q),
      )
      .map((p) => ({
        id: p.id,
        category: p.category,
        title: p.title,
        body: p.body,
        subjectTag: p.subjectTag,
        resourceUrl: p.resourceUrl,
        authorId: p.authorId,
        authorName: p.authorName,
        isMine: p.authorId === actor.authorId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        reactionCounts: Object.fromEntries(
          Array.from(ALLOWED_REACTIONS).map((k) => [k, (p.reactions[k] || []).length]),
        ),
        myReactions: Array.from(ALLOWED_REACTIONS).filter((k) => (p.reactions[k] || []).includes(actor.key)),
        comments: (p.comments || [])
          .filter((c) => !c.hidden && !blockedAuthors.has(c.authorId))
          .map((c) => ({
            id: c.id,
            authorId: c.authorId,
            authorName: c.authorName,
            body: c.body,
            createdAt: c.createdAt,
            isMine: c.authorId === actor.authorId,
          })),
      }));

    res.json({ posts, blockedCount: blockedAuthors.size });
  });

  app.post('/api/community/posts', (req, res) => {
    const actor = getActorKey(req);
    if (!checkCooldown(`post:${actor.key}`, 10_000)) {
      res.status(429).json({ error: 'Please wait a few seconds before posting again.' });
      return;
    }

    const categoryRaw = cleanText(req.body?.category, 30) as CommunityCategory;
    if (!VALID_CATEGORIES.has(categoryRaw)) {
      res.status(400).json({ error: 'Choose a valid community category.' });
      return;
    }
    const title = cleanText(req.body?.title, 140);
    const body = cleanText(req.body?.body, 2500);
    const subjectTag = cleanText(req.body?.subjectTag || 'General', 40);
    const authorName = cleanText(req.body?.authorName || 'Student Learner', 60) || 'Student Learner';
    const resourceUrl = cleanSafeUrl(req.body?.resourceUrl);

    if (title.length < 4 || body.length < 10) {
      res.status(400).json({ error: 'Please add a clear title and at least a short explanation.' });
      return;
    }
    if (containsPiiWarning(title) || containsPiiWarning(body)) {
      res.status(400).json({
        error: 'For student safety, please remove email addresses or phone numbers before posting publicly.',
      });
      return;
    }
    if (req.body?.resourceUrl && !resourceUrl) {
      res.status(400).json({ error: 'Resource links must start with https:// or http://.' });
      return;
    }

    const now = new Date().toISOString();
    const post: CommunityPost = {
      id: `post_${crypto.randomBytes(6).toString('hex')}`,
      category: categoryRaw,
      title,
      body,
      subjectTag,
      ...(resourceUrl ? { resourceUrl } : {}),
      authorId: actor.authorId,
      authorName,
      createdAt: now,
      updatedAt: now,
      reactions: {},
      comments: [],
    };
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    posts.unshift(post);
    writeJsonAtomic(POSTS_FILE, posts.slice(0, 1000));
    res.status(201).json({ id: post.id, post });
  });

  app.post('/api/community/posts/:id/comments', (req, res) => {
    const actor = getActorKey(req);
    if (!checkCooldown(`cmt:${actor.key}`, 4_000)) {
      res.status(429).json({ error: 'Please wait a moment before commenting again.' });
      return;
    }
    const postId = cleanText(req.params.id, 80);
    const body = cleanText(req.body?.body, 1200);
    const authorName = cleanText(req.body?.authorName || 'Student Learner', 60) || 'Student Learner';

    if (body.length < 2) {
      res.status(400).json({ error: 'Write a short, helpful reply.' });
      return;
    }
    if (containsPiiWarning(body)) {
      res.status(400).json({
        error: 'For safety, do not share email addresses or phone numbers in public replies.',
      });
      return;
    }

    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    const target = posts.find((p) => p.id === postId && !p.hidden);
    if (!target) {
      res.status(404).json({ error: 'Discussion not found.' });
      return;
    }
    const comment: CommunityComment = {
      id: `cmt_${crypto.randomBytes(5).toString('hex')}`,
      authorId: actor.authorId,
      authorName,
      body,
      createdAt: new Date().toISOString(),
    };
    target.comments.push(comment);
    target.updatedAt = comment.createdAt;
    writeJsonAtomic(POSTS_FILE, posts);
    res.status(201).json({ comment });
  });

  app.post('/api/community/posts/:id/react', (req, res) => {
    const actor = getActorKey(req);
    const postId = cleanText(req.params.id, 80);
    const reaction = cleanText(req.body?.reaction, 24);
    if (!ALLOWED_REACTIONS.has(reaction)) {
      res.status(400).json({ error: 'Unsupported reaction.' });
      return;
    }
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    const target = posts.find((p) => p.id === postId && !p.hidden);
    if (!target) {
      res.status(404).json({ error: 'Discussion not found.' });
      return;
    }
    const list = new Set(target.reactions[reaction] || []);
    if (list.has(actor.key)) {
      list.delete(actor.key);
    } else {
      list.add(actor.key);
    }
    target.reactions[reaction] = Array.from(list);
    writeJsonAtomic(POSTS_FILE, posts);
    res.json({
      reactionCounts: Object.fromEntries(
        Array.from(ALLOWED_REACTIONS).map((k) => [k, (target.reactions[k] || []).length]),
      ),
      myReactions: Array.from(ALLOWED_REACTIONS).filter((k) => (target.reactions[k] || []).includes(actor.key)),
    });
  });

  app.delete('/api/community/posts/:id', (req, res) => {
    const actor = getActorKey(req);
    const postId = cleanText(req.params.id, 80);
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (posts[idx].authorId !== actor.authorId) {
      res.status(403).json({ error: 'You can only remove your own post.' });
      return;
    }
    posts.splice(idx, 1);
    writeJsonAtomic(POSTS_FILE, posts);
    res.json({ ok: true });
  });

  app.post('/api/community/reports', (req, res) => {
    const actor = getActorKey(req);
    if (!checkCooldown(`rep:${actor.key}`, 5_000)) {
      res.status(429).json({ error: 'Please wait a moment before sending another report.' });
      return;
    }
    const targetType = req.body?.targetType === 'comment' ? 'comment' : 'post';
    const postId = cleanText(req.body?.postId, 80);
    const commentId = cleanText(req.body?.commentId, 80) || undefined;
    const reason = cleanText(req.body?.reason, 400);
    if (!postId || reason.length < 4) {
      res.status(400).json({ error: 'Please share a brief reason for your report.' });
      return;
    }
    const reports = readJson<CommunityReport[]>(REPORTS_FILE, []);
    const report: CommunityReport = {
      id: `rep_${crypto.randomBytes(5).toString('hex')}`,
      targetType,
      postId,
      ...(commentId ? { commentId } : {}),
      reason,
      reporterKey: actor.authorId,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    reports.unshift(report);
    writeJsonAtomic(REPORTS_FILE, reports.slice(0, 500));
    res.status(201).json({ ok: true, id: report.id });
  });

  app.post('/api/community/block', (req, res) => {
    const actor = getActorKey(req);
    const targetAuthorId = cleanText(req.body?.authorId, 40);
    if (!targetAuthorId || targetAuthorId === actor.authorId) {
      res.status(400).json({ error: 'Invalid user to block.' });
      return;
    }
    const blocks = readJson<Record<string, string[]>>(BLOCKS_FILE, {});
    const set = new Set(blocks[actor.key] || []);
    if (req.body?.unblock) set.delete(targetAuthorId);
    else set.add(targetAuthorId);
    blocks[actor.key] = Array.from(set).slice(0, 200);
    writeJsonAtomic(BLOCKS_FILE, blocks);
    res.json({ ok: true, blockedCount: blocks[actor.key].length });
  });

  // ── Student Public Identity & Privacy Preferences ──
  app.get('/api/profile/community', (req, res) => {
    const actor = getActorKey(req);
    const all = readJson<Record<string, StudentPublicIdentity>>(IDENTITIES_FILE, {});
    const profile = all[actor.key] || {
      displayName: '',
      interests: [],
      visibility: 'community' as const,
      bio: '',
      updatedAt: '',
    };
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []).filter((p) => !p.hidden);
    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);

    res.json({
      profile,
      realActivity: {
        discussionsStarted: posts.filter((p) => p.authorId === actor.authorId).length,
        projectsShared: posts.filter((p) => p.authorId === actor.authorId && p.category === 'project').length,
        helpfulReplies: posts.reduce(
          (sum, p) => sum + p.comments.filter((c) => !c.hidden && c.authorId === actor.authorId).length,
          0,
        ),
        eventsRegistered: regs.filter((r) => r.studentKey === actor.key).length,
        submissionsMade: regs.filter((r) => r.studentKey === actor.key && Boolean(r.submission)).length,
        certificatesEarned: certs.filter((c) => c.studentKey === actor.key && c.status === 'valid').length,
      },
    });
  });

  app.put('/api/profile/community', (req, res) => {
    const actor = getActorKey(req);
    const displayName = cleanText(req.body?.displayName, 60);
    const bio = cleanText(req.body?.bio, 240);
    const visibilityRaw = cleanText(req.body?.visibility, 20);
    const visibility: StudentPublicIdentity['visibility'] =
      visibilityRaw === 'public' || visibilityRaw === 'private' ? visibilityRaw : 'community';
    const interests = Array.isArray(req.body?.interests)
      ? req.body.interests.map((x: unknown) => cleanText(x, 30)).filter(Boolean).slice(0, 8)
      : [];

    if (containsPiiWarning(bio)) {
      res.status(400).json({ error: 'For your privacy, please remove emails or phone numbers from your bio.' });
      return;
    }

    const all = readJson<Record<string, StudentPublicIdentity>>(IDENTITIES_FILE, {});
    all[actor.key] = {
      displayName,
      bio,
      interests,
      visibility,
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(IDENTITIES_FILE, all);
    res.json({ profile: all[actor.key] });
  });

  // ── 2027 Student Events & Challenges ──
  app.get('/api/events', (_req, res) => {
    const events = readJson<EventRecord[]>(EVENTS_FILE, []).filter((e) => e.status !== 'draft');
    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    res.json({
      events: events.map((e) => ({
        ...e,
        registrationCount: regs.filter((r) => r.eventId === e.id).length,
      })),
    });
  });

  app.get('/api/events/my/registrations', (req, res) => {
    const actor = getActorKey(req);
    const regs = readJson<EventRegistration[]>(REGS_FILE, []).filter((r) => r.studentKey === actor.key);
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const eventMap = new Map(events.map((e) => [e.id, e]));
    res.json({
      registrations: regs.map((r) => ({
        ...r,
        event: eventMap.get(r.eventId) || null,
      })),
    });
  });

  app.post('/api/events/:id/register', (req, res) => {
    const actor = getActorKey(req);
    const eventId = cleanText(req.params.id, 80);
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const event = events.find((e) => e.id === eventId);
    if (!event || event.status === 'draft') {
      res.status(404).json({ error: 'Event not found or not published yet.' });
      return;
    }
    if (event.status !== 'registration_open') {
      res.status(400).json({ error: `Registration is currently ${event.status.replace('_', ' ')}.` });
      return;
    }

    const displayName = cleanText(req.body?.displayName, 80);
    const certificateName = cleanText(req.body?.certificateName || displayName, 80);
    const gradeBand = cleanText(req.body?.gradeBand || '9-10', 20);
    const notes = cleanText(req.body?.notes, 400);

    if (displayName.length < 2 || certificateName.length < 2) {
      res.status(400).json({ error: 'Please enter your display name and preferred certificate name.' });
      return;
    }

    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    if (regs.some((r) => r.eventId === eventId && r.studentKey === actor.key)) {
      res.status(409).json({ error: 'You are already registered for this event.' });
      return;
    }

    const reg: EventRegistration = {
      id: `reg_${crypto.randomBytes(6).toString('hex')}`,
      eventId,
      studentKey: actor.key,
      displayName,
      certificateName,
      gradeBand,
      notes,
      registeredAt: new Date().toISOString(),
      participationVerified: false,
    };
    regs.unshift(reg);
    writeJsonAtomic(REGS_FILE, regs);
    void dispatchNotificationEvent({
      eventType: 'event.registered',
      idempotencyKey: `event.registered:${reg.id}`,
      studentKey: actor.key,
      title: `Registered for ${event.title}`,
      bodyLines: [`Your registration is confirmed for "${event.title}". Certificate name saved: ${certificateName}.`],
      adminSummaryLines: [`${displayName} registered for "${event.title}".`],
      metaRows: [
        { label: 'Event', value: event.title },
        { label: 'Participant', value: displayName },
        { label: 'Preferred Certificate Name', value: certificateName },
      ],
      ctaPath: '/events',
      inAppHref: '/events',
      preferenceCategory: 'events',
    });
    res.status(201).json({ registration: reg });
  });

  app.post('/api/events/:id/submit', (req, res) => {
    const actor = getActorKey(req);
    const eventId = cleanText(req.params.id, 80);
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const event = events.find((e) => e.id === eventId);
    if (!event || !['registration_open', 'registration_closed', 'ongoing'].includes(event.status)) {
      res.status(400).json({ error: 'Submissions are not currently open for this event.' });
      return;
    }

    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    const reg = regs.find((r) => r.eventId === eventId && r.studentKey === actor.key);
    if (!reg) {
      res.status(403).json({ error: 'Register for this event before submitting work.' });
      return;
    }

    const title = cleanText(req.body?.title, 120);
    const summary = cleanText(req.body?.summary, 2000);
    const link = cleanSafeUrl(req.body?.link);
    if (title.length < 3 || summary.length < 15) {
      res.status(400).json({ error: 'Please include a submission title and short explanation.' });
      return;
    }
    if (req.body?.link && !link) {
      res.status(400).json({ error: 'Submission links must start with https:// or http://.' });
      return;
    }

    reg.submission = {
      title,
      summary,
      ...(link ? { link } : {}),
      submittedAt: new Date().toISOString(),
      reviewStatus: 'pending',
    };
    writeJsonAtomic(REGS_FILE, regs);
    void dispatchNotificationEvent({
      eventType: 'project.submitted',
      idempotencyKey: `project.submitted:${reg.id}:${reg.submission.submittedAt}`,
      studentKey: actor.key,
      title: `Submission received for ${event.title}`,
      bodyLines: [`We received your submission "${title}". Our team will review it and update your status.`],
      adminSummaryLines: [`${reg.displayName} submitted "${title}" for "${event.title}".`],
      metaRows: [
        { label: 'Event', value: event.title },
        { label: 'Submission Title', value: title },
        { label: 'Participant', value: reg.displayName },
      ],
      ctaPath: '/events',
      inAppHref: '/events',
      preferenceCategory: 'events',
    });
    res.json({ registration: reg });
  });

  // ── Digital Certificates (Student view + Public Verification) ──
  app.get('/api/certificates/my', (req, res) => {
    const actor = getActorKey(req);
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, [])
      .filter((c) => c.studentKey === actor.key)
      .map((c) => ({
        ...c,
        verificationUrl: `${getBaseUrl(req)}/verify/${encodeURIComponent(c.certId)}`,
      }));
    res.json({ certificates: certs });
  });

  app.get('/api/certificates/verify/:certId', (req, res) => {
    const certId = cleanText(req.params.certId, 40).toUpperCase();
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);
    const found = certs.find((c) => c.certId.toUpperCase() === certId);
    if (!found) {
      res.status(404).json({
        found: false,
        valid: false,
        status: 'not_found',
        error: 'No Study Sathi certificate matches that ID.',
      });
      return;
    }
    res.json({
      found: true,
      valid: found.status === 'valid',
      status: found.status,
      certId: found.certId,
      recipientName: found.recipientName,
      eventTitle: found.eventTitle,
      certificateType: found.certificateType,
      achievementNote: found.achievementNote,
      issuerName: found.issuerName,
      issuerTitle: found.issuerTitle,
      issuerOrg: found.issuerOrg,
      issuedAt: found.issuedAt,
      revokedAt: found.revokedAt,
      revokedReason: found.revokedReason,
      verificationUrl: `${getBaseUrl(req)}/verify/${encodeURIComponent(found.certId)}`,
      accreditationNotice:
        'Issued by Study Sathi to recognize verified participation or completion within a Study Sathi activity. Does not imply external government or academic accreditation unless explicitly stated.',
    });
  });

  // ── Admin Control Centre Routes (Permission-Protected & Logged) ──
  app.get('/api/admin/community/overview', requireAdminAuth, (_req, res) => {
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    const reports = readJson<CommunityReport[]>(REPORTS_FILE, []);
    const announcements = readJson<AnnouncementRecord[]>(ANNOUNCEMENTS_FILE, []);
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);
    const audit = readJson<CommunityAuditEntry[]>(AUDIT_FILE, []);

    res.json({
      stats: {
        totalPosts: posts.length,
        hiddenPosts: posts.filter((p) => p.hidden).length,
        openReports: reports.filter((r) => r.status === 'open').length,
        announcements: announcements.length,
        draftEvents: events.filter((e) => e.status === 'draft').length,
        publishedEvents: events.filter((e) => e.status !== 'draft').length,
        totalRegistrations: regs.length,
        verifiedParticipants: regs.filter((r) => r.participationVerified).length,
        submissionsCount: regs.filter((r) => Boolean(r.submission)).length,
        validCertificates: certs.filter((c) => c.status === 'valid').length,
        revokedCertificates: certs.filter((c) => c.status === 'revoked').length,
      },
      draftTemplates: EVENT_2027_DRAFT_TEMPLATES,
      auditLog: audit.slice(0, 60),
    });
  });

  app.get('/api/admin/community/reports', requireAdminAuth, (_req, res) => {
    const reports = readJson<CommunityReport[]>(REPORTS_FILE, []);
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    res.json({ reports, posts });
  });

  app.post('/api/admin/community/posts/:id/moderate', requireAdminAuth, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const hide = Boolean(req.body?.hidden);
    const note = cleanText(req.body?.note, 200);
    const posts = readJson<CommunityPost[]>(POSTS_FILE, []);
    const target = posts.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    target.hidden = hide;
    target.moderationNote = note;
    target.updatedAt = new Date().toISOString();
    writeJsonAtomic(POSTS_FILE, posts);
    appendAudit(hide ? 'post.hide' : 'post.restore', 'post', id, `${hide ? 'Hidden' : 'Restored'} post "${target.title}".`);
    res.json({ post: target });
  });

  app.post('/api/admin/community/reports/:id/resolve', requireAdminAuth, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const status = req.body?.status === 'dismissed' ? 'dismissed' : 'resolved';
    const note = cleanText(req.body?.note, 240);
    const reports = readJson<CommunityReport[]>(REPORTS_FILE, []);
    const target = reports.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    target.status = status;
    target.resolutionNote = note;
    target.resolvedAt = new Date().toISOString();
    writeJsonAtomic(REPORTS_FILE, reports);
    appendAudit(`report.${status}`, 'report', id, `Marked report ${status}.`);
    res.json({ report: target });
  });

  // Admin: 2027 Events CRUD
  app.get('/api/admin/events', requireAdminAuth, (_req, res) => {
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    res.json({
      events: events.map((e) => ({
        ...e,
        registrationCount: regs.filter((r) => r.eventId === e.id).length,
        submissionCount: regs.filter((r) => r.eventId === e.id && Boolean(r.submission)).length,
      })),
      draftTemplates: EVENT_2027_DRAFT_TEMPLATES,
    });
  });

  app.post('/api/admin/events', requireAdminAuth, (req, res) => {
    const title = cleanText(req.body?.title, 140);
    const description = cleanText(req.body?.description, 2500);
    if (title.length < 4 || description.length < 10) {
      res.status(400).json({ error: 'Provide an event title and description.' });
      return;
    }
    const statusRaw = cleanText(req.body?.status || 'draft', 30) as EventStatus;
    const status: EventStatus = VALID_EVENT_STATUSES.has(statusRaw) ? statusRaw : 'draft';
    const certTypeRaw = cleanText(req.body?.certificateType || 'participation', 30) as CertificateType;
    const certificateType: CertificateType = VALID_CERT_TYPES.has(certTypeRaw) ? certTypeRaw : 'participation';
    const now = new Date().toISOString();
    const record: EventRecord = {
      id: `evt_${crypto.randomBytes(5).toString('hex')}`,
      title,
      description,
      category: (cleanText(req.body?.category || 'other', 30) as EventRecord['category']),
      coverNote: cleanText(req.body?.coverNote, 120),
      organizerName: cleanText(req.body?.organizerName || 'Study Sathi Team', 100),
      eligibility: cleanText(req.body?.eligibility, 500),
      rules: cleanText(req.body?.rules, 1200),
      participationInstructions: cleanText(req.body?.participationInstructions, 1200),
      submissionRequirements: cleanText(req.body?.submissionRequirements, 800),
      registrationOpenAt: cleanText(req.body?.registrationOpenAt, 40),
      registrationCloseAt: cleanText(req.body?.registrationCloseAt, 40),
      startsAt: cleanText(req.body?.startsAt, 40),
      endsAt: cleanText(req.body?.endsAt, 40),
      certificateEnabled: Boolean(req.body?.certificateEnabled ?? true),
      certificateType,
      resultsSummary: cleanText(req.body?.resultsSummary, 1000),
      status,
      createdAt: now,
      updatedAt: now,
    };
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    events.unshift(record);
    writeJsonAtomic(EVENTS_FILE, events);
    appendAudit('event.create', 'event', record.id, `Created event "${title}" (${status}).`);
    res.status(201).json({ event: record });
  });

  app.put('/api/admin/events/:id', requireAdminAuth, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const target = events.find((e) => e.id === id);
    if (!target) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const statusRaw = cleanText(req.body?.status || target.status, 30) as EventStatus;
    if (VALID_EVENT_STATUSES.has(statusRaw)) target.status = statusRaw;
    if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 4) target.title = cleanText(req.body.title, 140);
    if (typeof req.body?.description === 'string') target.description = cleanText(req.body.description, 2500);
    if (typeof req.body?.organizerName === 'string') target.organizerName = cleanText(req.body.organizerName, 100);
    if (typeof req.body?.eligibility === 'string') target.eligibility = cleanText(req.body.eligibility, 500);
    if (typeof req.body?.rules === 'string') target.rules = cleanText(req.body.rules, 1200);
    if (typeof req.body?.participationInstructions === 'string') target.participationInstructions = cleanText(req.body.participationInstructions, 1200);
    if (typeof req.body?.submissionRequirements === 'string') target.submissionRequirements = cleanText(req.body.submissionRequirements, 800);
    if (typeof req.body?.registrationOpenAt === 'string') target.registrationOpenAt = cleanText(req.body.registrationOpenAt, 40);
    if (typeof req.body?.registrationCloseAt === 'string') target.registrationCloseAt = cleanText(req.body.registrationCloseAt, 40);
    if (typeof req.body?.startsAt === 'string') target.startsAt = cleanText(req.body.startsAt, 40);
    if (typeof req.body?.endsAt === 'string') target.endsAt = cleanText(req.body.endsAt, 40);
    if (typeof req.body?.resultsSummary === 'string') target.resultsSummary = cleanText(req.body.resultsSummary, 1000);
    if (typeof req.body?.certificateEnabled === 'boolean') target.certificateEnabled = req.body.certificateEnabled;
    target.updatedAt = new Date().toISOString();
    writeJsonAtomic(EVENTS_FILE, events);
    appendAudit('event.update', 'event', target.id, `Updated event "${target.title}" (${target.status}).`);
    res.json({ event: target });
  });

  app.get('/api/admin/events/:id/registrations', requireAdminAuth, (req, res) => {
    const eventId = cleanText(req.params.id, 80);
    const regs = readJson<EventRegistration[]>(REGS_FILE, []).filter((r) => r.eventId === eventId);
    res.json({ registrations: regs });
  });

  app.post('/api/admin/events/:id/registrations/:regId/verify', requireAdminAuth, (req, res) => {
    const eventId = cleanText(req.params.id, 80);
    const regId = cleanText(req.params.regId, 80);
    const verified = Boolean(req.body?.verified);
    const note = cleanText(req.body?.note, 240);
    const reviewStatus = req.body?.reviewStatus;
    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    const reg = regs.find((r) => r.eventId === eventId && r.id === regId);
    if (!reg) {
      res.status(404).json({ error: 'Registration not found.' });
      return;
    }
    reg.participationVerified = verified;
    reg.verifiedAt = verified ? new Date().toISOString() : undefined;
    reg.verifiedNote = note;
    if (reg.submission && ['pending', 'approved', 'needs_revision'].includes(reviewStatus)) {
      reg.submission.reviewStatus = reviewStatus;
      reg.submission.reviewNote = note;
    }
    writeJsonAtomic(REGS_FILE, regs);
    appendAudit(
      verified ? 'registration.verify' : 'registration.unverify',
      'registration',
      reg.id,
      `${verified ? 'Verified' : 'Unverified'} participant ${reg.displayName}.`,
    );
    res.json({ registration: reg });
  });

  // Admin: Digital Certificates Management
  app.get('/api/admin/certificates', requireAdminAuth, (req, res) => {
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []).map((c) => ({
      ...c,
      verificationUrl: `${getBaseUrl(req)}/verify/${encodeURIComponent(c.certId)}`,
    }));
    res.json({ certificates: certs });
  });

  app.post('/api/admin/certificates/issue', requireAdminAuth, (req, res) => {
    const eventId = cleanText(req.body?.eventId, 80);
    const registrationId = cleanText(req.body?.registrationId, 80);
    const issuerName = cleanText(req.body?.issuerName, 80);
    const issuerTitle = cleanText(req.body?.issuerTitle || 'Authorized Event Coordinator', 80);
    const achievementNote = cleanText(req.body?.achievementNote, 240);
    const certTypeRaw = cleanText(req.body?.certificateType || 'participation', 30) as CertificateType;
    const certificateType: CertificateType = VALID_CERT_TYPES.has(certTypeRaw) ? certTypeRaw : 'participation';

    if (!issuerName) {
      res.status(400).json({ error: 'An authorized issuer name is required before issuing a certificate.' });
      return;
    }

    const events = readJson<EventRecord[]>(EVENTS_FILE, []);
    const event = events.find((e) => e.id === eventId);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    const regs = readJson<EventRegistration[]>(REGS_FILE, []);
    const reg = regs.find((r) => r.id === registrationId && r.eventId === eventId);
    if (!reg) {
      res.status(400).json({
        error: 'A verified event registration is required. Certificates are never issued from unverified names.',
      });
      return;
    }
    if (!reg.participationVerified) {
      res.status(400).json({
        error: 'Verify this student’s participation first before issuing a certificate.',
      });
      return;
    }

    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);
    const duplicate = certs.find(
      (c) => c.registrationId === reg.id && c.certificateType === certificateType && c.status === 'valid',
    );
    if (duplicate) {
      res.status(409).json({
        error: `A valid ${certificateType.replace('_', ' ')} certificate (${duplicate.certId}) already exists for this registration.`,
      });
      return;
    }

    const certId = `SS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const record: CertificateRecord = {
      certId,
      eventId: event.id,
      eventTitle: event.title,
      registrationId: reg.id,
      studentKey: reg.studentKey,
      recipientName: reg.certificateName || reg.displayName,
      certificateType,
      achievementNote,
      issuerName,
      issuerTitle,
      issuerOrg: 'Study Sathi',
      issuedAt: new Date().toISOString(),
      status: 'valid',
      correctionHistory: [],
    };
    certs.unshift(record);
    writeJsonAtomic(CERTS_FILE, certs);
    appendAudit('certificate.issue', 'certificate', certId, `Issued ${certificateType} certificate to ${record.recipientName} for ${event.title}.`);
    void dispatchNotificationEvent({
      eventType: 'certificate.issued',
      idempotencyKey: `certificate.issued:${certId}`,
      studentKey: record.studentKey,
      title: `Your certificate for ${event.title} is ready`,
      bodyLines: [
        `Congratulations, ${record.recipientName}! Your verified digital certificate (${certId}) has been issued.`,
        'You can view, print, or share its public verification QR code anytime.',
      ],
      adminSummaryLines: [`Issued ${certificateType} certificate ${certId} to ${record.recipientName}.`],
      metaRows: [
        { label: 'Certificate ID', value: certId },
        { label: 'Event', value: event.title },
        { label: 'Type', value: certificateType.replace('_', ' ') },
      ],
      ctaLabel: 'Verify Certificate',
      ctaPath: `/verify/${encodeURIComponent(certId)}`,
      inAppHref: `/verify/${encodeURIComponent(certId)}`,
      preferenceCategory: 'events',
    });
    res.status(201).json({
      certificate: {
        ...record,
        verificationUrl: `${getBaseUrl(req)}/verify/${encodeURIComponent(certId)}`,
      },
    });
  });

  app.put('/api/admin/certificates/:certId', requireAdminAuth, (req, res) => {
    const certId = cleanText(req.params.certId, 40).toUpperCase();
    const recipientName = cleanText(req.body?.recipientName, 80);
    const note = cleanText(req.body?.note || 'Name correction by authorized admin', 200);
    if (recipientName.length < 2) {
      res.status(400).json({ error: 'Provide the corrected recipient name.' });
      return;
    }
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);
    const target = certs.find((c) => c.certId.toUpperCase() === certId);
    if (!target) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    target.recipientName = recipientName;
    target.correctionHistory.push({ updatedAt: new Date().toISOString(), note });
    writeJsonAtomic(CERTS_FILE, certs);
    appendAudit('certificate.correct', 'certificate', target.certId, `Corrected certificate name: ${note}`);
    res.json({ certificate: target });
  });

  app.post('/api/admin/certificates/:certId/revoke', requireAdminAuth, (req, res) => {
    const certId = cleanText(req.params.certId, 40).toUpperCase();
    const reason = cleanText(req.body?.reason, 240);
    if (reason.length < 4) {
      res.status(400).json({ error: 'Provide a clear reason for revoking this certificate.' });
      return;
    }
    const certs = readJson<CertificateRecord[]>(CERTS_FILE, []);
    const target = certs.find((c) => c.certId.toUpperCase() === certId);
    if (!target) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    target.status = 'revoked';
    target.revokedAt = new Date().toISOString();
    target.revokedReason = reason;
    writeJsonAtomic(CERTS_FILE, certs);
    appendAudit('certificate.revoke', 'certificate', target.certId, `Revoked certificate: ${reason}`);
    res.json({ certificate: target });
  });
}
