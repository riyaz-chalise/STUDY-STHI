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
    return jsonResponse(request, { error: 'Learning Studio AI is not configured yet. Add GEMINI_API_KEY in Cloudflare Pages.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const contentType = String(body?.contentType || 'short_notes').trim();
  const subject = String(body?.subject || 'General').trim().slice(0, 80);
  const topic = String(body?.topic || '').trim().slice(0, 160);
  const classLevel = String(body?.classLevel || 'Class 10').trim().slice(0, 40);
  const language = body?.language === 'ne' || body?.language === 'en' ? body.language : 'both';
  const level = String(body?.level || 'Standard').trim().slice(0, 30);

  if (!topic) {
    return jsonResponse(request, { error: 'Please enter a chapter or topic to generate.' }, 400);
  }

  const baseSystem = `You are Gyanzy Learning Studio, a clear, accurate tutor for students worldwide (Classes 1–12). ${languageRule(language)} Level: ${level}. Class: ${classLevel}. Subject: ${subject}. Never fabricate official endorsements.`;
  const startedAt = Date.now();

  try {
    let data;
    if (contentType === 'flashcards') {
      data = await callGeminiJson(env, {
        input: `Generate 8 interactive study flashcards for ${classLevel} ${subject} — "${topic}". Each card has front, back, optional hint, and optional tag.`,
        system_instruction: baseSystem,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    hint: { type: 'string' },
                    tag: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['title', 'summary', 'cards'],
          },
        },
      });
    } else if (contentType === 'flowchart') {
      data = await callGeminiJson(env, {
        input: `Create a logical flowchart for ${classLevel} ${subject} — "${topic}" with 6 to 10 nodes (kind in start|step|decision|end, integer level starting at 0) and directed edges referencing existing node ids.`,
        system_instruction: baseSystem,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              nodes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    kind: { type: 'string', enum: ['start', 'step', 'decision', 'end'] },
                    level: { type: 'integer' },
                    detail: { type: 'string' },
                  },
                  required: ['id', 'label', 'kind', 'level'],
                },
              },
              edges: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    from: { type: 'string' },
                    to: { type: 'string' },
                    label: { type: 'string' },
                  },
                  required: ['from', 'to'],
                },
              },
            },
            required: ['title', 'summary', 'nodes', 'edges'],
          },
        },
      });
    } else if (contentType === 'mind_map') {
      data = await callGeminiJson(env, {
        input: `Create a concept mind map for ${classLevel} ${subject} — "${topic}" with 1 root label, 4 to 6 primary branches (with short summaries), and 2 to 4 concise leaf sub-topics under each branch.`,
        system_instruction: baseSystem,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              root: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        label: { type: 'string' },
                        summary: { type: 'string' },
                        children: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: { label: { type: 'string' } },
                            required: ['label'],
                          },
                        },
                      },
                      required: ['label', 'children'],
                    },
                  },
                },
                required: ['label', 'children'],
              },
            },
            required: ['title', 'summary', 'root'],
          },
        },
      });
    } else {
      const promptMap = {
        detailed_notes: `Write comprehensive detailed study notes for ${classLevel} ${subject} — "${topic}" with markdown headings, core theory, formulas, worked examples, common mistakes, and summary.`,
        short_notes: `Write crisp high-yield revision notes for ${classLevel} ${subject} — "${topic}" with headings, bullet points, key formulas, and exam reminders.`,
        step_by_step: `Write a clear step-by-step conceptual explanation for ${classLevel} ${subject} — "${topic}" explaining why each step works, one worked walkthrough, and a quick check question.`,
        important_questions: `Create 8–10 important practice questions for ${classLevel} ${subject} — "${topic}" grouped by short, medium, and long answers with concise model guidance.`,
        key_concepts: `List essential key concepts, definitions, laws, and formulas for ${classLevel} ${subject} — "${topic}" in structured markdown.`,
        examples_summary: `Provide 3–4 progressive worked examples for ${classLevel} ${subject} — "${topic}" followed by a concise takeaway summary.`,
      };
      const promptBody = promptMap[contentType];
      if (!promptBody) {
        return jsonResponse(request, { error: 'This Learning Studio format is not available on the edge runtime yet.' }, 400);
      }
      data = await callGeminiJson(env, {
        input: `${promptBody}\nReturn title, 1–2 sentence summary, full formatted markdown, and 3–5 keyTakeaways.`,
        system_instruction: baseSystem,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              markdown: { type: 'string' },
              keyTakeaways: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'summary', 'markdown', 'keyTakeaways'],
          },
        },
      });
    }

    return jsonResponse(
      request,
      {
        contentType,
        subject,
        topic,
        classLevel,
        language,
        level,
        ...data,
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
