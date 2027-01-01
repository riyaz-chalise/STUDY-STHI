// Shared Cloudflare Pages Functions helper for Gyanzy Gemini AI endpoints.
// Prefix "_" ensures Cloudflare Pages treats this file as an internal module, not a route.

const INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const FALLBACK_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'];
const REQUEST_TIMEOUT_MS = 22000;

export function corsHeaders(request, methods = 'POST, OPTIONS') {
  const origin = request?.headers?.get('Origin') || '';
  const allowOrigin =
    origin && /^https:\/\/([a-z0-9-]+\.)?(pages\.dev|web\.app|firebaseapp\.com|run\.app)$/i.test(origin)
      ? origin
      : '';
  const headers = {
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-study-email, x-student-uid',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

export function optionsResponse(request, methods = 'POST, OPTIONS') {
  return new Response(null, { status: 204, headers: corsHeaders(request, methods) });
}

export function jsonResponse(request, data, status = 200, methods = 'POST, OPTIONS') {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request, methods),
    },
  });
}

export function getGeminiKeyPool(env) {
  const rawNames = [
    'GEMINI_API_KEY',
    'GEMINI_API_KEYS',
    'GEMINI_API_KEY1',
    'GEMINI_API_KEY2',
    'GEMINI_API_KEY3',
    'GEMINI_API_KEY_1',
    'GEMINI_API_KEY_2',
    'GEMINI_API_KEY_3',
    'GOOGLE_API_KEY',
  ];
  const seen = new Set();
  const pool = [];
  for (const name of rawNames) {
    const val = String(env?.[name] || '');
    if (!val.trim()) continue;
    for (const part of val.split(/[\s,;]+/)) {
      const trimmed = part.trim();
      if (trimmed && trimmed !== 'MY_GEMINI_API_KEY' && !seen.has(trimmed)) {
        seen.add(trimmed);
        pool.push(trimmed);
      }
    }
  }
  return pool;
}

export function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mime_type: match[1], data: match[2] };
}

function extractTextFromInteraction(payload) {
  if (!payload || typeof payload !== 'object') return '';
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  // Fallback traversal for raw REST response shapes
  const outputs = Array.isArray(payload.outputs) ? payload.outputs : [];
  for (let i = outputs.length - 1; i >= 0; i--) {
    const out = outputs[i];
    if (typeof out?.text === 'string' && out.text.trim()) return out.text.trim();
    if (Array.isArray(out?.content)) {
      const texts = out.content
        .filter((c) => c && typeof c.text === 'string')
        .map((c) => c.text)
        .join('');
      if (texts.trim()) return texts.trim();
    }
  }
  const steps = Array.isArray(payload.steps) ? payload.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (typeof s?.text === 'string' && s.text.trim()) return s.text.trim();
    if (Array.isArray(s?.content)) {
      const texts = s.content
        .filter((c) => c && typeof c.text === 'string')
        .map((c) => c.text)
        .join('');
      if (texts.trim()) return texts.trim();
    }
  }
  return '';
}

export function friendlyAiError(status, rawMsg = '') {
  const lower = String(rawMsg || '').toLowerCase();
  if (status === 429 || lower.includes('quota') || lower.includes('rate')) {
    return {
      status: 429,
      message: 'AI tutor capacity is temporarily busy. Please wait a few seconds and try again.',
    };
  }
  if (status === 401 || status === 403 || lower.includes('api key')) {
    return {
      status: 503,
      message: 'AI service key configuration needs attention on Cloudflare Pages.',
    };
  }
  if (status === 504 || lower.includes('abort') || lower.includes('timeout')) {
    return {
      status: 504,
      message: 'The AI tutor took too long to respond. Please try again.',
    };
  }
  if (status >= 400 && status < 500) {
    return {
      status,
      message: 'Could not process that request. Please simplify your input and try again.',
    };
  }
  return {
    status: 502,
    message: 'The AI tutor is temporarily unavailable. Please try again in a moment.',
  };
}

export async function callGeminiInteraction(env, body, { model, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const keys = getGeminiKeyPool(env);
  if (keys.length === 0) {
    throw Object.assign(
      new Error('AI service is not configured. Set GEMINI_API_KEY in Cloudflare Pages environment variables.'),
      { httpStatus: 503 },
    );
  }

  const models = model ? [model] : FALLBACK_MODELS;
  let lastErr = null;
  for (let m = 0; m < models.length; m++) {
    const activeModel = models[m];
    for (let i = 0; i < keys.length; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const resp = await fetch(INTERACTIONS_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': keys[i],
            'User-Agent': 'aistudio-build',
          },
          signal: controller.signal,
          body: JSON.stringify({ model: activeModel, store: false, ...body }),
        });

        if (!resp.ok) {
          const text = await resp.text().catch(() => '');
          const shouldRetry = resp.status === 429 || resp.status >= 500 || resp.status === 403 || resp.status === 401;
          lastErr = Object.assign(new Error(text.slice(0, 200) || `Upstream HTTP ${resp.status}`), {
            httpStatus: resp.status,
          });
          if (shouldRetry && (i < keys.length - 1 || m < models.length - 1)) continue;
          throw lastErr;
        }

        const payload = await resp.json();
        const text = extractTextFromInteraction(payload);
        if (!text) {
          lastErr = Object.assign(new Error('Empty AI response'), { httpStatus: 502 });
          if (i < keys.length - 1 || m < models.length - 1) continue;
          throw lastErr;
        }
        return { text, payload, model: activeModel };
      } catch (err) {
        lastErr = err;
        const status = err?.httpStatus || (err?.name === 'AbortError' ? 504 : 502);
        const canRetry = status === 429 || status >= 500 || status === 403 || status === 401;
        if (canRetry && (i < keys.length - 1 || m < models.length - 1)) continue;
        throw Object.assign(err instanceof Error ? err : new Error('Upstream error'), { httpStatus: status });
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw lastErr || Object.assign(new Error('AI request failed'), { httpStatus: 502 });
}

export async function openGeminiStream(env, body, { model, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const keys = getGeminiKeyPool(env);
  if (keys.length === 0) {
    throw Object.assign(
      new Error('AI service is not configured. Set GEMINI_API_KEY in Cloudflare Pages environment variables.'),
      { httpStatus: 503 },
    );
  }

  const models = model ? [model] : FALLBACK_MODELS;
  let lastErr = null;
  for (let m = 0; m < models.length; m++) {
    const activeModel = models[m];
    for (let i = 0; i < keys.length; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const resp = await fetch(`${INTERACTIONS_URL}?alt=sse`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            'x-goog-api-key': keys[i],
            'User-Agent': 'aistudio-build',
          },
          signal: controller.signal,
          body: JSON.stringify({ model: activeModel, store: false, stream: true, ...body }),
        });
        clearTimeout(timer);

        if (!resp.ok || !resp.body) {
          const text = await resp.text().catch(() => '');
          const shouldRetry = resp.status === 429 || resp.status >= 500 || resp.status === 403 || resp.status === 401;
          lastErr = Object.assign(new Error(text.slice(0, 200) || `Upstream HTTP ${resp.status}`), {
            httpStatus: resp.status,
          });
          if (shouldRetry && (i < keys.length - 1 || m < models.length - 1)) continue;
          throw lastErr;
        }

        return resp;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        const status = err?.httpStatus || (err?.name === 'AbortError' ? 504 : 502);
        const canRetry = status === 429 || status >= 500 || status === 403 || status === 401;
        if (canRetry && (i < keys.length - 1 || m < models.length - 1)) continue;
        throw Object.assign(err instanceof Error ? err : new Error('Upstream error'), { httpStatus: status });
      }
    }
  }

  throw lastErr || Object.assign(new Error('AI stream failed'), { httpStatus: 502 });
}

export async function callGeminiJson(env, body, options = {}) {
  const { text } = await callGeminiInteraction(env, body, options);
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  return JSON.parse(cleaned);
}

export function extractDeltaText(event) {
  if (!event || typeof event !== 'object') return '';
  if (
    (event.event_type === 'step.delta' || event.event_type === 'content.delta') &&
    event.delta?.type === 'text' &&
    typeof event.delta.text === 'string'
  ) {
    return event.delta.text;
  }
  if (event.delta?.type === 'text' && typeof event.delta.text === 'string') {
    return event.delta.text;
  }
  if (typeof event.text === 'string') return event.text;
  return '';
}

export function languageRule(lang) {
  if (lang === 'ne') {
    return 'Respond clearly in natural Nepali (Devanagari script), keeping math symbols and code accurate.';
  }
  if (lang === 'en') {
    return 'Respond in crisp, clear, globally accessible English.';
  }
  return 'Respond clearly in English and add a short helpful Nepali (Devanagari) recap where useful so bilingual learners benefit.';
}
