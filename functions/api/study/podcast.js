import { callGeminiJson, friendlyAiError, getGeminiKeyPool, jsonResponse, optionsResponse } from '../_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'POST, OPTIONS');
}

export async function onRequestPost({ request, env }) {
  if (getGeminiKeyPool(env).length === 0) {
    return jsonResponse(request, { error: 'AI service is not configured yet. Add GEMINI_API_KEY in Cloudflare Pages.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const gradeBand = String(body?.gradeBand || '9-10').slice(0, 20);
  const subject = String(body?.subject || 'Science').slice(0, 60);
  const topic = String(body?.topic || "Ohm's Law").slice(0, 120);

  try {
    const parsed = await callGeminiJson(env, {
      input: `Create a lively, friendly 2-minute conversational mini-podcast script in natural Nepanglish (simple English mixed with approachable Nepali phrases) for Class ${gradeBand}, Subject: ${subject}, Topic: ${topic}. Use two alternating hosts: "Aarav Dai" and "Prakriti Didi" with 4 to 6 short dialogue turns explaining the core concept and ending with one exam tip.`,
      system_instruction: 'You produce crisp, warm, accurate revision podcasts for students.',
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

    const lines = Array.isArray(parsed.lines)
      ? parsed.lines.slice(0, 6).map((l, idx) => ({
          speaker: String(l?.speaker || '').toLowerCase().includes('prakriti')
            ? 'Prakriti Didi'
            : String(l?.speaker || '').toLowerCase().includes('aarav')
              ? 'Aarav Dai'
              : idx % 2 === 0
                ? 'Aarav Dai'
                : 'Prakriti Didi',
          text: String(l?.text || ''),
        }))
      : [];

    return jsonResponse(
      request,
      {
        id: `pod-${Date.now()}`,
        title: parsed.title || topic,
        subject: `${subject} · Class ${gradeBand}`,
        durationLabel: parsed.durationLabel || '2:00',
        summary: parsed.summary || '',
        lines,
      },
      200,
    );
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }
}
