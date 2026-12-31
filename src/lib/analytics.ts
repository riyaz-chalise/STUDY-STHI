// Lightweight, non-PII client analytics beacon helper.
// Sends strictly allowlisted events to /api/analytics/event without blocking UI.

const ANON_KEY = 'study_sathi_anon_actor_v1';

function getAnonActorId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let existing = window.localStorage.getItem(ANON_KEY);
    if (!existing || existing.length < 8) {
      existing =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `a_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(ANON_KEY, existing);
    }
    return existing;
  } catch {
    return 'anon';
  }
}

export type AnalyticsEventName =
  | 'page_view'
  | 'signup'
  | 'login'
  | 'ai_ask'
  | 'ai_grade'
  | 'ai_quiz'
  | 'ai_notes'
  | 'ai_chat'
  | 'ai_podcast'
  | 'ai_plan'
  | 'voice_turn'
  | 'flashcard_review'
  | 'focus_complete'
  | 'note_saved'
  | 'group_created'
  | 'group_joined'
  | 'resource_shared'
  | 'referral_share'
  | 'referral_click'
  | 'plan_view';

export function trackEvent(event: AnalyticsEventName, meta?: string, uid?: string | null) {
  if (typeof window === 'undefined') return;
  const actorId = uid && uid.length >= 6 ? uid : getAnonActorId();
  const payload = JSON.stringify({
    event,
    actorId,
    ...(meta ? { meta: meta.slice(0, 64) } : {}),
  });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
      return;
    }
  } catch {
    // Fallback to fetch
  }
  void fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Non-blocking
  });
}

const PENDING_REF_KEY = 'study_sathi_pending_referral_v1';

export function savePendingReferralCode(code: string) {
  if (typeof window === 'undefined') return;
  const clean = code.trim().toUpperCase();
  if (/^SS-[A-Z0-9]{6}$/.test(clean)) {
    try {
      window.localStorage.setItem(PENDING_REF_KEY, clean);
    } catch {
      // Ignore storage errors
    }
  }
}

export function getPendingReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(PENDING_REF_KEY);
    return val && /^SS-[A-Z0-9]{6}$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function clearPendingReferralCode() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // Ignore
  }
}
