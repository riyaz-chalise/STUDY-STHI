import {
  corsHeaders,
  extractDeltaText,
  friendlyAiError,
  getGeminiKeyPool,
  jsonResponse,
  languageRule,
  openGeminiStream,
  optionsResponse,
} from '../_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'POST, OPTIONS');
}

export async function onRequestPost({ request, env }) {
  if (getGeminiKeyPool(env).length === 0) {
    return jsonResponse(
      request,
      { error: 'AI Tutor is not configured yet. Please add GEMINI_API_KEY in Cloudflare Pages.' },
      503,
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  const messages = rawMessages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }));

  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
    return jsonResponse(request, { error: 'Please send a valid message to continue the conversation.' }, 400);
  }

  const subject = String(body?.subject || 'General').trim().slice(0, 80);
  const classLevel = String(body?.classLevel || 'Class 10 (SEE)').trim().slice(0, 40);
  const chapter = String(body?.chapter || '').trim().slice(0, 120);
  const language = body?.language === 'ne' || body?.language === 'en' ? body.language : 'both';
  const hintFirst = body?.hintFirst !== false;

  const systemInstruction = `You are Gyanzy AI Tutor, a calm, clear, supportive teacher helping students understand concepts deeply.
Context: Class ${classLevel} | Subject: ${subject}${chapter ? ` | Chapter/Topic: ${chapter}` : ''}.
Language: ${languageRule(language)}
Pedagogy: ${
    hintFirst
      ? 'HINT-FIRST MODE: Start with a gentle guiding hint and key concept/formula so the student can think first.'
      : 'FULL EXPLANATION MODE: Provide a clear, structured, step-by-step explanation with examples and key takeaways.'
  }
Formatting: Use clean Markdown headings, bullet lists, numbered steps, and readable math notation.`;

  const prompt = messages.length > 1
    ? `${messages.slice(0, -1).map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`).join('\n\n')}\n\nStudent: ${messages[messages.length - 1].content}`
    : messages[0].content;

  let upstream;
  try {
    upstream = await openGeminiStream(env, {
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
    });
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const startedAt = Date.now();

  const stream = new ReadableStream({
    async start(controller) {
      const writeEvent = (event, payload) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`));
      };
      try {
        const reader = upstream.body.getReader();
        let buffer = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() || '';
          for (const block of blocks) {
            for (const rawLine of block.split(/\r?\n/)) {
              const line = rawLine.trim();
              if (!line.startsWith('data:')) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr || jsonStr === '[DONE]') continue;
              try {
                const evt = JSON.parse(jsonStr);
                const text = extractDeltaText(evt);
                if (text) writeEvent('delta', { text });
              } catch {
                // Skip non-JSON keepalive
              }
            }
          }
        }
        writeEvent('done', {
          meta: {
            provider: 'gemini',
            model: 'gemini-helium',
            latencyMs: Date.now() - startedAt,
            failoversUsed: 0,
          },
        });
      } catch (err) {
        const info = friendlyAiError(err?.httpStatus || 502, err?.message);
        writeEvent('error', { error: info.message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      ...corsHeaders(request, 'POST, OPTIONS'),
    },
  });
}
