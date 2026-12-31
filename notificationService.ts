import type express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type NotificationEventType =
  | 'user.registered'
  | 'user.email_verified'
  | 'user.logged_in'
  | 'user.password_reset_requested'
  | 'user.account_deleted'
  | 'subscription.purchased'
  | 'subscription.activated'
  | 'subscription.upgraded'
  | 'subscription.downgraded'
  | 'subscription.cancelled'
  | 'subscription.expired'
  | 'payment.succeeded'
  | 'payment.failed'
  | 'payment.refunded'
  | 'event.registered'
  | 'project.submitted'
  | 'certificate.issued'
  | 'community.reply'
  | 'community.moderation'
  | 'community.announcement'
  | 'support.created'
  | 'security.alert'
  | 'system.integration_failed'
  | 'admin.test_email';

export interface NotificationLedgerEntry {
  id: string;
  idempotencyKey: string;
  eventType: NotificationEventType;
  recipient: string;
  audience: 'student' | 'admin';
  template: string;
  status: 'sent' | 'failed' | 'skipped_unconfigured' | 'suppressed_preference' | 'duplicate_blocked';
  providerMessageId?: string;
  failureReason?: string;
  attempts: number;
  createdAt: string;
  sentAt?: string;
}

export interface AdminNotificationSettings {
  adminEmail: string;
  alerts: {
    registrations: boolean;
    emailVerifications: boolean;
    logins: boolean; // Off by default to avoid inbox noise
    passwordResets: boolean;
    accountDeletions: boolean;
    subscriptions: boolean;
    payments: boolean;
    events: boolean;
    support: boolean;
    security: boolean;
    systemErrors: boolean;
  };
  activitySummaryFrequency: 'off' | 'daily' | 'weekly';
  sendStudentNewLoginAlert: boolean;
  updatedAt: string;
}

export interface StudentNotificationPreferences {
  accountSecurity: true; // Essential security emails remain separate and always on
  learningReminders: boolean;
  eventAnnouncements: boolean;
  communityNotifications: boolean;
  productUpdates: boolean;
  marketingEmails: boolean;
  updatedAt: string;
}

export interface InAppNotification {
  id: string;
  recipientKey: string; // e.g. 'uid:xxx', 'admin', 'broadcast:all'
  eventType: NotificationEventType;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEDGER_FILE = path.join(DATA_DIR, 'notification_ledger.json');
const ADMIN_SETTINGS_FILE = path.join(DATA_DIR, 'admin_notification_settings.json');
const STUDENT_PREFS_FILE = path.join(DATA_DIR, 'student_notification_prefs.json');
const IN_APP_FILE = path.join(DATA_DIR, 'in_app_notifications.json');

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

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  const clean = email.trim();
  return clean.length >= 5 && clean.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM || '').trim();
  const adminEmailEnv = (process.env.RESEND_ADMIN_EMAIL || process.env.ALERT_EMAIL || '').trim();
  const appBaseUrl = (process.env.APP_BASE_URL || process.env.APP_URL || 'http://localhost:3000')
    .trim()
    .replace(/\/+$/, '');
  return { apiKey, fromEmail, adminEmailEnv, appBaseUrl };
}

export function getAdminNotificationSettings(): AdminNotificationSettings {
  const { adminEmailEnv } = getResendConfig();
  const defaults: AdminNotificationSettings = {
    adminEmail: adminEmailEnv,
    alerts: {
      registrations: true,
      emailVerifications: false,
      logins: false,
      passwordResets: false,
      accountDeletions: true,
      subscriptions: true,
      payments: true,
      events: true,
      support: true,
      security: true,
      systemErrors: true,
    },
    activitySummaryFrequency: 'weekly',
    sendStudentNewLoginAlert: true,
    updatedAt: '',
  };
  const saved = readJson<Partial<AdminNotificationSettings>>(ADMIN_SETTINGS_FILE, {});
  return {
    ...defaults,
    ...saved,
    adminEmail: saved.adminEmail || defaults.adminEmail,
    alerts: {
      ...defaults.alerts,
      ...(saved.alerts || {}),
    },
  };
}

export function getStudentNotificationPrefs(studentKey: string): StudentNotificationPreferences {
  const all = readJson<Record<string, Partial<StudentNotificationPreferences>>>(STUDENT_PREFS_FILE, {});
  const saved = all[studentKey] || {};
  return {
    accountSecurity: true,
    learningReminders: Boolean(saved.learningReminders ?? false),
    eventAnnouncements: Boolean(saved.eventAnnouncements ?? true),
    communityNotifications: Boolean(saved.communityNotifications ?? true),
    productUpdates: Boolean(saved.productUpdates ?? false),
    marketingEmails: Boolean(saved.marketingEmails ?? false),
    updatedAt: saved.updatedAt || '',
  };
}

function buildBrandedEmailHtml(opts: {
  baseUrl: string;
  preheader: string;
  greeting: string;
  title: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  metaRows?: { label: string; value: string }[];
  isEssential?: boolean;
  recipientEmail?: string;
}): string {
  const safeBase = /^https?:\/\//i.test(opts.baseUrl) ? opts.baseUrl : 'https://studysathi.pages.dev';
  const logoUrl = `${safeBase}/pwa-192x192.png`;
  const safeCtaUrl = opts.ctaUrl && /^https?:\/\//i.test(opts.ctaUrl) ? opts.ctaUrl : safeBase;
  const prefsUrl = `${safeBase}/dashboard`;
  const unsubNote = opts.isEssential
    ? 'This is an essential account or security notification from Study Sathi.'
    : `You received this because you enabled these updates in your Study Sathi preferences. Manage or unsubscribe anytime at ${escapeHtml(prefsUrl)}.`;

  const metaHtml = opts.metaRows && opts.metaRows.length > 0
    ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:20px 0;background:#F8F9FA;border:1px solid #E5E7EB;border-radius:10px;">
        ${opts.metaRows
          .map(
            (r) => `<tr>
              <td style="padding:10px 14px;font-size:12px;color:#6B7280;border-bottom:1px solid #E5E7EB;width:36%;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(r.label)}</td>
              <td style="padding:10px 14px;font-size:13px;color:#111827;font-weight:600;border-bottom:1px solid #E5E7EB;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(r.value)}</td>
            </tr>`,
          )
          .join('')}
      </table>`
    : '';

  const bodyHtml = opts.bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#374151;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(line)}</p>`,
    )
    .join('');

  const ctaHtml = opts.ctaLabel
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 12px 0;">
        <tr>
          <td bgcolor="#2563EB" style="border-radius:10px;">
            <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;font-family:Arial,Helvetica,sans-serif;">
              ${escapeHtml(opts.ctaLabel)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 16px 0;font-size:12px;line-height:1.5;color:#6B7280;font-family:Arial,Helvetica,sans-serif;word-break:break-all;">
        If the button does not open, copy this link: <a href="${escapeHtml(safeCtaUrl)}" style="color:#2563EB;">${escapeHtml(safeCtaUrl)}</a>
      </p>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <title>${escapeHtml(opts.title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F3F4F6;">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</span>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F3F4F6;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:22px 28px;border-bottom:1px solid #F3F4F6;background:#FFFFFF;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-right:10px;vertical-align:middle;">
                      <img src="${escapeHtml(logoUrl)}" width="36" height="36" alt="Study Sathi" style="display:block;border-radius:8px;border:1px solid #E5E7EB;" />
                    </td>
                    <td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:800;color:#111827;">
                      Study <span style="color:#2563EB;">Sathi</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 18px 28px;">
                <p style="margin:0 0 8px 0;font-size:13px;font-weight:600;color:#2563EB;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(opts.greeting)}</p>
                <h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;color:#111827;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(opts.title)}</h1>
                ${bodyHtml}
                ${metaHtml}
                ${ctaHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px 24px 28px;background-color:#F8F9FA;border-top:1px solid #E5E7EB;">
                <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#6B7280;font-family:Arial,Helvetica,sans-serif;">
                  Need help? Visit <a href="${escapeHtml(safeBase + '/contact')}" style="color:#2563EB;text-decoration:none;">Study Sathi Support</a>.
                </p>
                <p style="margin:0 0 6px 0;font-size:11px;line-height:1.5;color:#9CA3AF;font-family:Arial,Helvetica,sans-serif;">
                  ${unsubNote}
                </p>
                <p style="margin:0;font-size:11px;color:#9CA3AF;font-family:Arial,Helvetica,sans-serif;">
                  © ${new Date().getFullYear()} Study Sathi · Hint-First Learning for Students Worldwide.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function recordInAppNotification(item: Omit<InAppNotification, 'id' | 'read' | 'createdAt'>) {
  const list = readJson<InAppNotification[]>(IN_APP_FILE, []);
  const entry: InAppNotification = {
    id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
    ...item,
    read: false,
    createdAt: new Date().toISOString(),
  };
  list.unshift(entry);
  writeJsonAtomic(IN_APP_FILE, list.slice(0, 1000));
  return entry;
}

function recordLedger(entry: NotificationLedgerEntry) {
  const list = readJson<NotificationLedgerEntry[]>(LEDGER_FILE, []);
  list.unshift(entry);
  writeJsonAtomic(LEDGER_FILE, list.slice(0, 1000));
}

function hasDuplicateIdempotency(idempotencyKey: string, recipient: string): boolean {
  const list = readJson<NotificationLedgerEntry[]>(LEDGER_FILE, []);
  return list.some(
    (e) =>
      e.idempotencyKey === idempotencyKey &&
      e.recipient.toLowerCase() === recipient.toLowerCase() &&
      e.status === 'sent',
  );
}

async function sendViaResend(params: {
  idempotencyKey: string;
  eventType: NotificationEventType;
  recipient: string;
  audience: 'student' | 'admin';
  template: string;
  subject: string;
  html: string;
  text: string;
}): Promise<NotificationLedgerEntry> {
  const { apiKey, fromEmail } = getResendConfig();
  const now = new Date().toISOString();

  if (!isValidEmail(params.recipient)) {
    const entry: NotificationLedgerEntry = {
      id: `led_${crypto.randomBytes(6).toString('hex')}`,
      idempotencyKey: params.idempotencyKey,
      eventType: params.eventType,
      recipient: params.recipient,
      audience: params.audience,
      template: params.template,
      status: 'failed',
      failureReason: 'Invalid recipient email address.',
      attempts: 0,
      createdAt: now,
    };
    recordLedger(entry);
    return entry;
  }

  if (hasDuplicateIdempotency(params.idempotencyKey, params.recipient)) {
    const entry: NotificationLedgerEntry = {
      id: `led_${crypto.randomBytes(6).toString('hex')}`,
      idempotencyKey: params.idempotencyKey,
      eventType: params.eventType,
      recipient: params.recipient,
      audience: params.audience,
      template: params.template,
      status: 'duplicate_blocked',
      failureReason: 'Duplicate event skipped by idempotency key.',
      attempts: 0,
      createdAt: now,
    };
    recordLedger(entry);
    return entry;
  }

  if (!apiKey || !fromEmail) {
    const entry: NotificationLedgerEntry = {
      id: `led_${crypto.randomBytes(6).toString('hex')}`,
      idempotencyKey: params.idempotencyKey,
      eventType: params.eventType,
      recipient: params.recipient,
      audience: params.audience,
      template: params.template,
      status: 'skipped_unconfigured',
      failureReason: !apiKey
        ? 'RESEND_API_KEY is not configured in Settings > Secrets.'
        : 'RESEND_FROM_EMAIL (or EMAIL_FROM) is not configured in Settings > Secrets.',
      attempts: 0,
      createdAt: now,
    };
    recordLedger(entry);
    return entry;
  }

  let attempts = 0;
  let lastError = '';
  for (let i = 0; i < 3; i++) {
    attempts += 1;
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `${params.idempotencyKey}:${params.audience}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.recipient],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
      if (resp.ok && payload.id) {
        const entry: NotificationLedgerEntry = {
          id: `led_${crypto.randomBytes(6).toString('hex')}`,
          idempotencyKey: params.idempotencyKey,
          eventType: params.eventType,
          recipient: params.recipient,
          audience: params.audience,
          template: params.template,
          status: 'sent',
          providerMessageId: payload.id,
          attempts,
          createdAt: now,
          sentAt: new Date().toISOString(),
        };
        recordLedger(entry);
        return entry;
      }
      lastError = payload.message || payload.name || `Resend HTTP ${resp.status}`;
      if (resp.status >= 400 && resp.status < 500 && resp.status !== 429) {
        break; // Non-retryable client error
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error calling Resend';
    }
    if (i < 2) {
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, i)));
    }
  }

  const entry: NotificationLedgerEntry = {
    id: `led_${crypto.randomBytes(6).toString('hex')}`,
    idempotencyKey: params.idempotencyKey,
    eventType: params.eventType,
    recipient: params.recipient,
    audience: params.audience,
    template: params.template,
    status: 'failed',
    failureReason: lastError.slice(0, 300),
    attempts,
    createdAt: now,
  };
  recordLedger(entry);
  return entry;
}

export interface DispatchEventPayload {
  eventType: NotificationEventType;
  idempotencyKey: string;
  studentKey?: string;
  studentEmail?: string;
  studentName?: string;
  subject?: string;
  title: string;
  bodyLines: string[];
  adminSummaryLines?: string[];
  metaRows?: { label: string; value: string }[];
  ctaLabel?: string;
  ctaPath?: string;
  inAppHref?: string;
  preferenceCategory?: 'essential' | 'learning' | 'events' | 'community' | 'product' | 'marketing';
  skipAdmin?: boolean;
  skipStudent?: boolean;
}

function shouldSendAdmin(eventType: NotificationEventType, settings: AdminNotificationSettings): boolean {
  switch (eventType) {
    case 'user.registered':
      return settings.alerts.registrations;
    case 'user.email_verified':
      return settings.alerts.emailVerifications;
    case 'user.logged_in':
      return settings.alerts.logins;
    case 'user.password_reset_requested':
      return settings.alerts.passwordResets;
    case 'user.account_deleted':
      return settings.alerts.accountDeletions;
    case 'subscription.purchased':
    case 'subscription.activated':
    case 'subscription.upgraded':
    case 'subscription.downgraded':
    case 'subscription.cancelled':
    case 'subscription.expired':
      return settings.alerts.subscriptions;
    case 'payment.succeeded':
    case 'payment.failed':
    case 'payment.refunded':
      return settings.alerts.payments;
    case 'event.registered':
    case 'project.submitted':
    case 'certificate.issued':
      return settings.alerts.events;
    case 'support.created':
      return settings.alerts.support;
    case 'security.alert':
      return settings.alerts.security;
    case 'system.integration_failed':
      return settings.alerts.systemErrors;
    default:
      return false;
  }
}

export async function dispatchNotificationEvent(event: DispatchEventPayload): Promise<{
  student?: NotificationLedgerEntry;
  admin?: NotificationLedgerEntry;
}> {
  const { appBaseUrl } = getResendConfig();
  const settings = getAdminNotificationSettings();
  const results: { student?: NotificationLedgerEntry; admin?: NotificationLedgerEntry } = {};

  // Always write genuine in-app notification record (never fake!)
  if (event.studentKey && !event.skipStudent) {
    recordInAppNotification({
      recipientKey: event.studentKey,
      eventType: event.eventType,
      title: event.title,
      body: event.bodyLines[0] || '',
      href: event.inAppHref || event.ctaPath || '/dashboard',
    });
  }
  if (!event.skipAdmin && shouldSendAdmin(event.eventType, settings)) {
    recordInAppNotification({
      recipientKey: 'admin',
      eventType: event.eventType,
      title: `[Admin] ${event.title}`,
      body: (event.adminSummaryLines || event.bodyLines)[0] || '',
      href: '/dashboard',
    });
  }

  // Student Email
  if (!event.skipStudent && event.studentEmail) {
    const category = event.preferenceCategory || 'essential';
    let allowed = true;
    if (event.studentKey && category !== 'essential') {
      const prefs = getStudentNotificationPrefs(event.studentKey);
      if (category === 'learning') allowed = prefs.learningReminders;
      if (category === 'events') allowed = prefs.eventAnnouncements;
      if (category === 'community') allowed = prefs.communityNotifications;
      if (category === 'product') allowed = prefs.productUpdates;
      if (category === 'marketing') allowed = prefs.marketingEmails;
      if (event.eventType === 'user.logged_in' && !settings.sendStudentNewLoginAlert) allowed = false;
    }

    if (!allowed) {
      const suppressed: NotificationLedgerEntry = {
        id: `led_${crypto.randomBytes(6).toString('hex')}`,
        idempotencyKey: event.idempotencyKey,
        eventType: event.eventType,
        recipient: event.studentEmail,
        audience: 'student',
        template: event.eventType,
        status: 'suppressed_preference',
        failureReason: `Student preference disabled for category "${category}".`,
        attempts: 0,
        createdAt: new Date().toISOString(),
      };
      recordLedger(suppressed);
      results.student = suppressed;
    } else {
      const ctaUrl = event.ctaPath ? `${appBaseUrl}${event.ctaPath}` : appBaseUrl;
      const html = buildBrandedEmailHtml({
        baseUrl: appBaseUrl,
        preheader: event.title,
        greeting: event.studentName ? `Hi ${event.studentName},` : 'Hello,',
        title: event.title,
        bodyLines: event.bodyLines,
        metaRows: event.metaRows,
        ctaLabel: event.ctaLabel || 'Open Study Sathi',
        ctaUrl,
        isEssential: category === 'essential',
        recipientEmail: event.studentEmail,
      });
      const text = [
        event.studentName ? `Hi ${event.studentName},` : 'Hello,',
        '',
        event.title,
        '',
        ...event.bodyLines,
        '',
        ...(event.metaRows || []).map((r) => `${r.label}: ${r.value}`),
        '',
        `Open Study Sathi: ${ctaUrl}`,
      ].join('\n');

      results.student = await sendViaResend({
        idempotencyKey: event.idempotencyKey,
        eventType: event.eventType,
        recipient: event.studentEmail,
        audience: 'student',
        template: event.eventType,
        subject: event.subject || event.title,
        html,
        text,
      });
    }
  }

  // Admin Email
  if (!event.skipAdmin && shouldSendAdmin(event.eventType, settings) && settings.adminEmail) {
    const adminLines = event.adminSummaryLines || event.bodyLines;
    const ctaUrl = `${appBaseUrl}/dashboard`;
    const html = buildBrandedEmailHtml({
      baseUrl: appBaseUrl,
      preheader: `[Admin] ${event.title}`,
      greeting: 'Study Sathi Admin Alert',
      title: event.title,
      bodyLines: adminLines,
      metaRows: [
        { label: 'Event Type', value: event.eventType },
        { label: 'Recorded At', value: new Date().toISOString() },
        ...(event.metaRows || []),
      ],
      ctaLabel: 'Open Admin Control Centre',
      ctaUrl,
      isEssential: true,
    });
    const text = [
      `[Study Sathi Admin] ${event.title}`,
      `Event: ${event.eventType}`,
      '',
      ...adminLines,
      '',
      ...(event.metaRows || []).map((r) => `${r.label}: ${r.value}`),
      '',
      `Admin Dashboard: ${ctaUrl}`,
    ].join('\n');

    results.admin = await sendViaResend({
      idempotencyKey: `${event.idempotencyKey}:admin`,
      eventType: event.eventType,
      recipient: settings.adminEmail,
      audience: 'admin',
      template: 'admin.event_alert',
      subject: `[Study Sathi] ${event.subject || event.title}`,
      html,
      text,
    });
  }

  return results;
}

const accountEventBuckets = new Map<string, number[]>();
function isAccountEventRateLimited(key: string): boolean {
  const now = Date.now();
  const list = (accountEventBuckets.get(key) || []).filter((ts) => now - ts < 60_000);
  if (list.length >= 10) return true;
  list.push(now);
  accountEventBuckets.set(key, list);
  return false;
}

function getStudentKey(req: express.Request): string {
  const raw = String(req.headers['x-student-uid'] || req.query.studentKey || '').trim();
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return clean ? `uid:${clean}` : '';
}

export function registerNotificationRoutes(
  app: express.Express,
  requireAdminAuth: express.RequestHandler,
) {
  // Public readiness status (never returns any secrets)
  app.get('/api/notifications/status', (_req, res) => {
    const cfg = getResendConfig();
    const settings = getAdminNotificationSettings();
    res.json({
      resendConfigured: Boolean(cfg.apiKey),
      fromEmailConfigured: Boolean(cfg.fromEmail),
      adminEmailConfigured: Boolean(settings.adminEmail),
      appBaseUrlConfigured: Boolean(cfg.appBaseUrl && !cfg.appBaseUrl.includes('localhost')),
      fromDomainVerifiedRequired: true,
    });
  });

  // Student in-app notification centre
  app.get('/api/notifications/in-app', (req, res) => {
    const studentKey = getStudentKey(req);
    const list = readJson<InAppNotification[]>(IN_APP_FILE, []);
    const visible = list.filter(
      (n) => n.recipientKey === 'broadcast:all' || (studentKey && n.recipientKey === studentKey),
    );
    res.json({
      notifications: visible.slice(0, 40),
      unreadCount: visible.filter((n) => !n.read).length,
    });
  });

  app.post('/api/notifications/in-app/:id/read', (req, res) => {
    const id = String(req.params.id || '').trim();
    const studentKey = getStudentKey(req);
    const list = readJson<InAppNotification[]>(IN_APP_FILE, []);
    const target = list.find(
      (n) => n.id === id && (n.recipientKey === 'broadcast:all' || (studentKey && n.recipientKey === studentKey)),
    );
    if (!target) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    target.read = true;
    writeJsonAtomic(IN_APP_FILE, list);
    res.json({ ok: true });
  });

  app.post('/api/notifications/in-app/read-all', (req, res) => {
    const studentKey = getStudentKey(req);
    if (!studentKey) {
      res.json({ ok: true });
      return;
    }
    const list = readJson<InAppNotification[]>(IN_APP_FILE, []);
    let changed = false;
    for (const n of list) {
      if ((n.recipientKey === studentKey || n.recipientKey === 'broadcast:all') && !n.read) {
        n.read = true;
        changed = true;
      }
    }
    if (changed) writeJsonAtomic(IN_APP_FILE, list);
    res.json({ ok: true });
  });

  // Student notification preferences
  app.get('/api/notifications/preferences', (req, res) => {
    const studentKey = getStudentKey(req);
    if (!studentKey) {
      res.json({
        preferences: {
          accountSecurity: true,
          learningReminders: false,
          eventAnnouncements: true,
          communityNotifications: true,
          productUpdates: false,
          marketingEmails: false,
          updatedAt: '',
        },
      });
      return;
    }
    res.json({ preferences: getStudentNotificationPrefs(studentKey) });
  });

  app.put('/api/notifications/preferences', (req, res) => {
    const studentKey = getStudentKey(req);
    if (!studentKey) {
      res.status(401).json({ error: 'Sign in to save notification preferences.' });
      return;
    }
    const all = readJson<Record<string, StudentNotificationPreferences>>(STUDENT_PREFS_FILE, {});
    all[studentKey] = {
      accountSecurity: true,
      learningReminders: Boolean(req.body?.learningReminders),
      eventAnnouncements: Boolean(req.body?.eventAnnouncements),
      communityNotifications: Boolean(req.body?.communityNotifications),
      productUpdates: Boolean(req.body?.productUpdates),
      marketingEmails: Boolean(req.body?.marketingEmails),
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(STUDENT_PREFS_FILE, all);
    res.json({ preferences: all[studentKey] });
  });

  // Rate-limited bridge for real client-side Firebase auth lifecycle events
  app.post('/api/notifications/events/account', async (req, res) => {
    const ip = String(req.ip || 'local');
    if (isAccountEventRateLimited(ip)) {
      res.status(429).json({ error: 'Too many notification requests.' });
      return;
    }
    const eventType = String(req.body?.eventType || '') as NotificationEventType;
    const allowed: NotificationEventType[] = [
      'user.registered',
      'user.email_verified',
      'user.logged_in',
      'user.password_reset_requested',
      'user.account_deleted',
    ];
    if (!allowed.includes(eventType)) {
      res.status(400).json({ error: 'Unsupported account event.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const displayName = String(req.body?.displayName || '').trim().slice(0, 60);
    const uid = String(req.body?.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }

    const dayKey = new Date().toISOString().slice(0, 10);
    const idempotencyKey =
      eventType === 'user.logged_in'
        ? `${eventType}:${uid || email}:${dayKey}`
        : `${eventType}:${uid || email}`;

    const copyMap: Record<string, { title: string; lines: string[]; cta: string; path: string }> = {
      'user.registered': {
        title: 'Welcome to Study Sathi',
        lines: [
          'Your Free Forever learning workspace is ready. Take things at your own pace—asking questions and making mistakes are part of learning.',
          'Explore the hint-first AI Tutor, Notes, Mistake Vault, and Student Community whenever you are ready.',
        ],
        cta: 'Open My Study Studio',
        path: '/dashboard',
      },
      'user.email_verified': {
        title: 'Your email is verified',
        lines: ['Thank you for verifying your email address. Cloud sync and verified participation features are now ready for your account.'],
        cta: 'Go to Dashboard',
        path: '/dashboard',
      },
      'user.logged_in': {
        title: 'New sign-in to your Study Sathi account',
        lines: [
          'We noticed a sign-in to your Study Sathi account today. If this was you, no action is needed.',
          'If you do not recognize this sign-in, please reset your password right away.',
        ],
        cta: 'Review Account Settings',
        path: '/dashboard',
      },
      'user.password_reset_requested': {
        title: 'Password reset requested',
        lines: ['A password reset email was requested for your Study Sathi account via Firebase Authentication. Follow the secure link sent to your inbox if this was you.'],
        cta: 'Return to Sign In',
        path: '/login',
      },
      'user.account_deleted': {
        title: 'Your Study Sathi account has been deleted',
        lines: ['We confirm that your account deletion request has been processed. Thank you for learning with Study Sathi—you are always welcome back anytime.'],
        cta: 'Visit Study Sathi',
        path: '/',
      },
    };
    const copy = copyMap[eventType];
    const outcome = await dispatchNotificationEvent({
      eventType,
      idempotencyKey,
      studentKey: uid ? `uid:${uid}` : undefined,
      studentEmail: email,
      studentName: displayName || undefined,
      subject: copy.title,
      title: copy.title,
      bodyLines: copy.lines,
      adminSummaryLines: [`Account lifecycle event recorded for ${displayName || 'a learner'}.`],
      metaRows: [
        { label: 'Account Email', value: email },
        { label: 'Display Name', value: displayName || 'Not provided' },
      ],
      ctaLabel: copy.cta,
      ctaPath: copy.path,
      preferenceCategory: 'essential',
    });
    res.json({ ok: true, studentStatus: outcome.student?.status, adminStatus: outcome.admin?.status });
  });

  // ── Admin Notification Control Centre ──
  app.get('/api/admin/notifications/settings', requireAdminAuth, (_req, res) => {
    const cfg = getResendConfig();
    res.json({
      settings: getAdminNotificationSettings(),
      readiness: {
        resendConfigured: Boolean(cfg.apiKey),
        fromEmailConfigured: Boolean(cfg.fromEmail),
        adminEmailConfigured: Boolean(cfg.adminEmailEnv || getAdminNotificationSettings().adminEmail),
        appBaseUrl: cfg.appBaseUrl,
      },
    });
  });

  app.put('/api/admin/notifications/settings', requireAdminAuth, (req, res) => {
    const current = getAdminNotificationSettings();
    const nextAdminEmail = String(req.body?.adminEmail ?? current.adminEmail).trim();
    if (nextAdminEmail && !isValidEmail(nextAdminEmail)) {
      res.status(400).json({ error: 'Enter a valid administrator email address.' });
      return;
    }
    const nextAlerts = { ...current.alerts };
    if (req.body?.alerts && typeof req.body.alerts === 'object') {
      for (const k of Object.keys(nextAlerts) as (keyof AdminNotificationSettings['alerts'])[]) {
        if (typeof req.body.alerts[k] === 'boolean') nextAlerts[k] = req.body.alerts[k];
      }
    }
    const freq = String(req.body?.activitySummaryFrequency || current.activitySummaryFrequency);
    const updated: AdminNotificationSettings = {
      adminEmail: nextAdminEmail,
      alerts: nextAlerts,
      activitySummaryFrequency: freq === 'daily' || freq === 'off' ? freq : 'weekly',
      sendStudentNewLoginAlert: Boolean(req.body?.sendStudentNewLoginAlert ?? current.sendStudentNewLoginAlert),
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(ADMIN_SETTINGS_FILE, updated);
    res.json({ settings: updated });
  });

  app.get('/api/admin/notifications/ledger', requireAdminAuth, (req, res) => {
    const statusFilter = String(req.query.status || 'all');
    const list = readJson<NotificationLedgerEntry[]>(LEDGER_FILE, []);
    const filtered = statusFilter === 'all' ? list : list.filter((e) => e.status === statusFilter);
    res.json({
      entries: filtered.slice(0, 120),
      summary: {
        total: list.length,
        sent: list.filter((e) => e.status === 'sent').length,
        failed: list.filter((e) => e.status === 'failed').length,
        skippedUnconfigured: list.filter((e) => e.status === 'skipped_unconfigured').length,
        suppressedPreference: list.filter((e) => e.status === 'suppressed_preference').length,
        duplicateBlocked: list.filter((e) => e.status === 'duplicate_blocked').length,
      },
    });
  });

  app.post('/api/admin/notifications/test', requireAdminAuth, async (req, res) => {
    const settings = getAdminNotificationSettings();
    const target = String(req.body?.to || settings.adminEmail || '').trim();
    if (!isValidEmail(target)) {
      res.status(400).json({ error: 'Configure a valid recipient email address first.' });
      return;
    }
    const { appBaseUrl } = getResendConfig();
    const html = buildBrandedEmailHtml({
      baseUrl: appBaseUrl,
      preheader: 'Study Sathi Resend delivery test',
      greeting: 'Study Sathi Admin Test',
      title: 'Email Automation Delivery Test',
      bodyLines: [
        'This is a live test email requested from the Study Sathi Admin Control Centre via Resend.',
        'If you received this message, your sending domain, RESEND_API_KEY, and sender configuration are working properly.',
      ],
      metaRows: [
        { label: 'Sent To', value: target },
        { label: 'Timestamp', value: new Date().toISOString() },
      ],
      ctaLabel: 'Open Admin Control Centre',
      ctaUrl: `${appBaseUrl}/dashboard`,
      isEssential: true,
    });
    const entry = await sendViaResend({
      idempotencyKey: `admin.test_email:${Date.now()}`,
      eventType: 'admin.test_email',
      recipient: target,
      audience: 'admin',
      template: 'admin.test_email',
      subject: 'Study Sathi — Resend Test Email',
      html,
      text: `Study Sathi Resend Test Email sent to ${target} at ${new Date().toISOString()}`,
    });
    res.status(entry.status === 'sent' ? 200 : 502).json({ entry });
  });
}
