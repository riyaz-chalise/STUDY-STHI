import { getGeminiKeyPool, jsonResponse, optionsResponse } from './_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'GET, OPTIONS');
}

export async function onRequestGet({ request, env }) {
  const keyPool = getGeminiKeyPool(env);
  const d1Bound = Boolean(env?.DB);
  const emailAlertsConfigured = Boolean(
    String(env?.RESEND_API_KEY || '').trim() &&
      String(env?.ALERT_EMAIL || env?.RESEND_ADMIN_EMAIL || '').trim(),
  );
  const adminKeyConfigured = Boolean(
    String(env?.ADMIN_PASSWORD || env?.ADMIN_KEY || '').trim(),
  );

  return jsonResponse(
    request,
    {
      ok: true,
      runtime: 'cloudflare-pages',
      aiConfigured: keyPool.length > 0,
      aiBackupKeysCount: Math.max(0, keyPool.length - 1),
      paymentsConfigured: d1Bound,
      contactConfigured: d1Bound,
      emailAlertsConfigured,
      adminKeyConfigured,
      routes: [
        { path: '/api/chat/stream', model: 'gemini-helium', role: 'Streaming AI Tutor (SSE)' },
        { path: '/api/tutor/chat', model: 'gemini-helium', role: 'Multi-Turn AI Tutor (SSE)' },
        { path: '/api/study/ask', model: 'gemini-helium', role: 'Hint-First Homework Helper' },
        { path: '/api/study/grade-answer', model: 'gemini-helium', role: 'Answer Sheet Checker' },
        { path: '/api/study/generate-quiz', model: 'gemini-helium', role: 'Chapter Quiz Generator' },
        { path: '/api/study/exam-plan', model: 'gemini-helium', role: '30-Day Study Planner' },
        { path: '/api/study/podcast', model: 'gemini-helium', role: '2-Host Revision Podcast Script' },
        { path: '/api/studio/generate', model: 'gemini-helium', role: 'AI Learning Studio' },
        { path: '/api/mock/generate', model: 'gemini-helium', role: 'AI Mock Test Generator' },
        { path: '/api/mock/evaluate', model: 'gemini-helium', role: 'AI Mock Test Evaluator' },
        { path: '/api/plans', model: 'edge-static', role: 'Subscription Plans' },
        { path: '/api/health', model: 'edge-health', role: 'Runtime Readiness Check' },
      ],
      checkedAt: new Date().toISOString(),
    },
    200,
    'GET, OPTIONS',
  );
}
