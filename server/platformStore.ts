import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type RegisteredRole = 'student' | 'parent' | 'teacher';

export interface RegisteredUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: RegisteredRole;
  gradeBand: string;
  language: 'en' | 'ne' | 'both';
  status: 'active' | 'suspended';
  parentCodeVerified: boolean;
  aiRequests: number;
  spamFlags: number;
  createdAt: string;
  lastSeenAt: string;
}

export interface SpamReportRecord {
  id: string;
  reporterEmail: string;
  category: 'spam' | 'inaccurate_ai' | 'abuse' | 'bug' | 'other';
  target: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PlatformSettings {
  registrationOpen: boolean;
  parentSignupEnabled: boolean;
  maintenanceBanner: string;
  aiRequestsPerMinute: number;
}

export interface AiUsageCounters {
  total: number;
  successes: number;
  failures: number;
  failovers: number;
  byEndpoint: Record<string, number>;
  byDay: Record<string, number>;
}

export interface PlatformStore {
  users: Record<string, RegisteredUserRecord>;
  reports: SpamReportRecord[];
  aiUsage: AiUsageCounters;
  settings: PlatformSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PLATFORM_FILE = path.resolve(DATA_DIR, 'platform.json');

const DEFAULT_SETTINGS: PlatformSettings = {
  registrationOpen: true,
  parentSignupEnabled: true,
  maintenanceBanner: '',
  aiRequestsPerMinute: 25,
};

function defaultStore(): PlatformStore {
  return {
    users: {},
    reports: [],
    aiUsage: {
      total: 0,
      successes: 0,
      failures: 0,
      failovers: 0,
      byEndpoint: {},
      byDay: {},
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readPlatformStore(): PlatformStore {
  ensureDir();
  try {
    if (fs.existsSync(PLATFORM_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PLATFORM_FILE, 'utf8')) as Partial<PlatformStore>;
      return {
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        aiUsage: {
          total: Number(parsed.aiUsage?.total) || 0,
          successes: Number(parsed.aiUsage?.successes) || 0,
          failures: Number(parsed.aiUsage?.failures) || 0,
          failovers: Number(parsed.aiUsage?.failovers) || 0,
          byEndpoint: parsed.aiUsage?.byEndpoint && typeof parsed.aiUsage.byEndpoint === 'object' ? parsed.aiUsage.byEndpoint : {},
          byDay: parsed.aiUsage?.byDay && typeof parsed.aiUsage.byDay === 'object' ? parsed.aiUsage.byDay : {},
        },
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
        },
      };
    }
  } catch (err) {
    console.error('Could not read platform store:', err);
  }
  return defaultStore();
}

export function writePlatformStore(store: PlatformStore) {
  ensureDir();
  const tmpFile = `${PLATFORM_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, PLATFORM_FILE);
}

export function recordAiUsageEvent(
  endpoint: string,
  outcome: 'success' | 'failure',
  failoversUsed = 0,
  userEmail?: string,
) {
  try {
    const store = readPlatformStore();
    const dayKey = new Date().toISOString().slice(0, 10);
    store.aiUsage.total += 1;
    if (outcome === 'success') store.aiUsage.successes += 1;
    else store.aiUsage.failures += 1;
    store.aiUsage.failovers += Math.max(0, failoversUsed);
    store.aiUsage.byEndpoint[endpoint] = (store.aiUsage.byEndpoint[endpoint] || 0) + 1;
    store.aiUsage.byDay[dayKey] = (store.aiUsage.byDay[dayKey] || 0) + 1;

    // Keep last 90 days of daily rollup
    const dayKeys = Object.keys(store.aiUsage.byDay).sort();
    if (dayKeys.length > 90) {
      for (const oldKey of dayKeys.slice(0, dayKeys.length - 90)) {
        delete store.aiUsage.byDay[oldKey];
      }
    }

    if (userEmail) {
      const cleanEmail = userEmail.trim().toLowerCase();
      const found = Object.values(store.users).find((u) => u.email === cleanEmail);
      if (found) {
        found.aiRequests = (found.aiRequests || 0) + 1;
        found.lastSeenAt = new Date().toISOString();
      }
    }
    writePlatformStore(store);
  } catch {
    // Non-fatal telemetry write
  }
}

export function isUserSuspendedByEmail(email?: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const store = readPlatformStore();
  return Object.values(store.users).some((u) => u.email === clean && u.status === 'suspended');
}
