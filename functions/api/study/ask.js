import {
  callGeminiJson,
  friendlyAiError,
  getGeminiKeyPool,
  jsonResponse,
  optionsResponse,
  parseDataUrl,
} from '../_gemini.js';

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

  const {
    question = '',
    gradeBand = '9-10',
    subject = 'Mathematics',
    language = 'both',
    imageDataUrl,
  } = body || {};

  const cleanQuestion = String(question).trim().slice(0, 1500);
  const parsedImage = parseDataUrl(imageDataUrl);
  if (!cleanQuestion && !parsedImage) {
    return jsonResponse(request, { error: 'Please type a question or attach a photo of your textbook problem.' }, 400);
  }

  const langGuide =
    language === 'ne'
      ? 'Write explanations in clear, simple Nepali (Devanagari script), keeping math symbols accurate.'
      : language === 'en'
        ? 'Write explanations in crisp, simple English suitable for school students.'
        : 'Write explanations clearly in English first, followed by a brief helpful Nepali (Devanagari) summary line.';

  const systemInstruction = `You are Gyanzy, a warm, encouraging hint-first tutor for students in Classes 1 to 12.
Never just dump a raw final answer to copy. Guide the student with progressive hints, core formula/concept, guided steps, and one quick reflection question.
Level: Grade Band ${String(gradeBand).slice(0, 20)}. Subject: ${String(subject).slice(0, 60)}.
Language rule: ${langGuide}`;

  const promptText = cleanQuestion
    ? `Help a Class ${gradeBand} student solve this ${subject} problem using a hint-first approach:\n"${cleanQuestion}"`
    : `Read the attached photo of a Class ${gradeBand} ${subject} textbook question and guide the student step-by-step using a hint-first approach.`;

  const input = parsedImage
    ? [
        { type: 'image', mime_type: parsedImage.mime_type, data: parsedImage.data },
        { type: 'text', text: promptText },
      ]
    : promptText;

  try {
    const data = await callGeminiJson(env, {
      input,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            topicTitle: { type: 'string' },
            difficulty: { type: 'string' },
            firstHint: { type: 'string' },
            conceptKey: { type: 'string' },
            guidedSteps: { type: 'array', items: { type: 'string' } },
            finalCheckAnswer: { type: 'string' },
            nepaliSummary: { type: 'string' },
            selfCheckQuestion: { type: 'string' },
            examTip: { type: 'string' },
          },
          required: [
            'topicTitle',
            'difficulty',
            'firstHint',
            'conceptKey',
            'guidedSteps',
            'finalCheckAnswer',
            'nepaliSummary',
            'selfCheckQuestion',
            'examTip',
          ],
        },
      },
    });
    return jsonResponse(request, data, 200);
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }
}
