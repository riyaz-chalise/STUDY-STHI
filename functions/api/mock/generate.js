import {
  callGeminiJson,
  friendlyAiError,
  getGeminiKeyPool,
  jsonResponse,
  languageRule,
  optionsResponse,
} from '../_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'POST, OPTIONS');
}

export async function onRequestPost({ request, env }) {
  if (getGeminiKeyPool(env).length === 0) {
    return jsonResponse(request, { error: 'Mock Test AI is not configured yet. Add GEMINI_API_KEY in Cloudflare Pages.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const subject = String(body?.subject || '').trim().slice(0, 80);
  const topic = String(body?.topic || '').trim().slice(0, 160);
  const classLevel = String(body?.classLevel || 'Class 10 (SEE)').trim().slice(0, 40);
  const difficulty = String(body?.difficulty || 'Medium').trim().slice(0, 30);
  const language = body?.language === 'ne' || body?.language === 'en' ? body.language : 'both';
  const count = Math.max(3, Math.min(20, Math.round(Number(body?.questionCount) || 5)));

  const allowedFormats = ['mcq', 'true_false', 'short_answer', 'long_answer'];
  const rawFormats = Array.isArray(body?.formats) ? body.formats : ['mcq'];
  const formats = rawFormats.filter((f) => allowedFormats.includes(f));
  const activeFormats = formats.length > 0 ? formats : ['mcq'];

  if (!subject || !topic) {
    return jsonResponse(request, { error: 'Please specify a subject and chapter or topic.' }, 400);
  }

  const startedAt = Date.now();
  try {
    const data = await callGeminiJson(
      env,
      {
        input: `Create a mock test with exactly ${count} questions.
Class: ${classLevel} | Subject: ${subject} | Chapter/Topic: ${topic} | Difficulty: ${difficulty}.
Allowed types: ${activeFormats.join(', ')}.
For mcq: 4 options, zero-based correctIndex (0..3), marks: 1.
For true_false: options ["True","False"], boolean correctBoolean, marks: 1.
For short_answer: 2-3 expectedKeyPoints, marks: 2 or 3.
For long_answer: 3-5 expectedKeyPoints, marks: 5.
Every question needs a short subtopic label and clear explanation.`,
        system_instruction: `You are an expert exam setter for Gyanzy. ${languageRule(language)} Create fair, unambiguous questions.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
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
        },
      },
      { timeoutMs: 30000 },
    );

    const questions = Array.isArray(data.questions)
      ? data.questions.slice(0, count).map((q, idx) => ({
          ...q,
          id: q.id || `q_${idx + 1}`,
          marks: Math.max(1, Math.min(10, Number(q.marks) || 1)),
        }))
      : [];

    return jsonResponse(
      request,
      {
        id: `mock_${Date.now()}`,
        subject,
        topic,
        classLevel,
        difficulty,
        language,
        title: data.title,
        instructions: data.instructions,
        durationMinutes: Math.max(5, Math.min(180, Number(data.durationMinutes) || Math.max(5, count * 2))),
        questions,
        meta: {
          provider: 'gemini',
          model: 'gemini-helium',
          latencyMs: Date.now() - startedAt,
          failoversUsed: 0,
        },
      },
      200,
    );
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }
}
