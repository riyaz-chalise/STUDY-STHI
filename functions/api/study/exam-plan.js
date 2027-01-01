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
  const examName = String(body?.examName || 'Upcoming Term Exam').slice(0, 120);
  const weakArea = String(body?.weakArea || 'Core concepts & practice problems').slice(0, 200);
  const dailyMinutes = Math.max(15, Math.min(480, Number(body?.dailyMinutes) || 90));

  try {
    const data = await callGeminiJson(env, {
      input: `Create a realistic 4-week (30-day) exam revision roadmap for a Class ${gradeBand} student preparing for ${examName}. Weak focus area: ${weakArea}. Available daily study time: ${dailyMinutes} minutes/day. Provide practical, achievable weekly tasks.`,
      system_instruction: 'You are a calm, practical study coach creating achievable 30-day revision plans.',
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
    return jsonResponse(request, data, 200);
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }
}
