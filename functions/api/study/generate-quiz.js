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
  const topic = String(body?.topic || 'Force and Motion').slice(0, 120);

  try {
    const data = await callGeminiJson(env, {
      input: `Create 4 crisp multiple-choice practice questions aligned with Class ${gradeBand}, Subject: ${subject}, Topic: ${topic}. Each question must have 4 short options, zero-based correctIndex, a simple explanation, and a short tag.`,
      system_instruction: 'You are an exam setter creating accurate, clear multiple-choice practice questions with zero ambiguity.',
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
    return jsonResponse(request, data, 200);
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }
}
