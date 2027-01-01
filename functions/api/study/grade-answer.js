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
    examLevel = 'SEE (Class 10)',
    subject = 'Mathematics',
    questionPrompt = '',
    studentAnswer = '',
    maxMarks = 4,
    imageDataUrl,
  } = body || {};

  const parsedImage = parseDataUrl(imageDataUrl);
  const cleanAnswer = String(studentAnswer).trim().slice(0, 4000);
  if (!cleanAnswer && !parsedImage) {
    return jsonResponse(request, { error: 'Please upload a photo of your written answer or type your solution.' }, 400);
  }

  const numericMax = Math.max(1, Math.min(20, Number(maxMarks) || 4));
  const systemInstruction = `You are an experienced board examiner grading student answers fairly using partial step marks for ${String(examLevel).slice(0, 60)}. Be constructive, specific, and accurate.`;
  const promptText = `Grade this ${String(subject).slice(0, 60)} answer for ${examLevel} (Total Marks: ${numericMax}).
Question: ${String(questionPrompt).slice(0, 1000) || 'Infer the question from the attached handwritten sheet.'}
${cleanAnswer ? `Student written answer:\n${cleanAnswer}` : 'Evaluate the handwritten answer shown in the attached photo.'}
Provide a realistic rubric breakdown summing cleanly to awardedMarks (between 0 and ${numericMax}).`;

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
            detectedQuestion: { type: 'string' },
            awardedMarks: { type: 'number' },
            maxMarks: { type: 'number' },
            verdict: { type: 'string' },
            rubric: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  criterion: { type: 'string' },
                  earned: { type: 'number' },
                  outOf: { type: 'number' },
                  note: { type: 'string' },
                },
                required: ['criterion', 'earned', 'outOf', 'note'],
              },
            },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            boardModelTip: { type: 'string' },
            parentSummary: { type: 'string' },
          },
          required: [
            'detectedQuestion',
            'awardedMarks',
            'maxMarks',
            'verdict',
            'rubric',
            'strengths',
            'improvements',
            'boardModelTip',
            'parentSummary',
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
