import {
  corsHeaders,
  extractDeltaText,
  friendlyAiError,
  getGeminiKeyPool,
  jsonResponse,
  languageRule,
  openGeminiStream,
  optionsResponse,
  parseDataUrl,
} from '../_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'POST, OPTIONS');
}

export async function onRequestPost({ request, env }) {
  if (getGeminiKeyPool(env).length === 0) {
    return jsonResponse(
      request,
      { error: 'AI Tutor is not configured yet. Please add GEMINI_API_KEY in Cloudflare Pages settings.' },
      503,
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const {
    messages = [],
    gradeBand = '9-10',
    subject = 'General',
    language = 'both',
    style = 'hint-first',
    imageDataUrl,
  } = body || {};

  const safeHistory = Array.isArray(messages)
    ? messages
        .slice(-16)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({
          role: m.role,
          content: String(m.content).trim().slice(0, 4000),
        }))
        .filter((m) => m.content.length > 0)
    : [];

  const parsedImage = parseDataUrl(imageDataUrl);
  if (safeHistory.length === 0 && !parsedImage) {
    return jsonResponse(request, { error: 'Please send a message or attach an image.' }, 400);
  }

  const styleRule =
    style === 'step-by-step'
      ? 'Break the solution down into numbered, easy-to-follow steps with reasoning at each step.'
      : style === 'simple'
        ? 'Explain as simply as possible using everyday examples and short sentences.'
        : style === 'exam-ready'
          ? 'Structure the explanation clearly for exam presentation: Key Concept, Method, Formula, Common Mistake to Avoid, and quick practice check.'
          : style === 'socratic'
            ? 'Coach the learner with thoughtful guiding questions so they discover the next step themselves before seeing the full solution.'
            : 'Follow a Hint-First approach: highlight the core concept/formula, give progressive hints, walk through the method clearly, and end with a quick check question so the student learns rather than copies.';

  const cleanSubject = String(subject || 'General').slice(0, 60);
  const cleanGrade = String(gradeBand || '9-10').slice(0, 20);

  const systemInstruction = `You are Gyanzy AI Tutor, a calm, world-class, encouraging learning companion for students globally (with optional support for Nepal CDC, BLE, SEE, and NEB curricula).
Current Subject: ${cleanSubject}
Level / Grade Band: ${cleanGrade}
Language: ${languageRule(language)}
Teaching Style: ${styleRule}

FORMATTING RULES:
- Use clean Markdown: concise headings, bullet/numbered lists, bold key terms, and Markdown tables when comparing items.
- Use LaTeX math notation wrapped in $...$ for inline formulas and $$...$$ for block equations.
- Wrap any code in fenced code blocks with the language name (e.g. \`\`\`python).
- Never invent citations, fake exam statistics, or pretend to see unreadable image content.
- Keep answers readable, structured, and focused on genuine understanding.`;

  const transcript = safeHistory
    .slice(0, -1)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n\n');
  const latestUserText =
    safeHistory[safeHistory.length - 1]?.content ||
    'Please help me analyze this attached image step by step.';

  const combinedPrompt = transcript
    ? `Conversation history:\n${transcript}\n\nLatest student message:\n${latestUserText}`
    : latestUserText;

  const input = parsedImage
    ? [
        { type: 'image', mime_type: parsedImage.mime_type, data: parsedImage.data },
        { type: 'text', text: combinedPrompt },
      ]
    : combinedPrompt;

  let upstream;
  try {
    upstream = await openGeminiStream(env, {
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
    });
  } catch (err) {
    const info = friendlyAiError(err?.httpStatus || 502, err?.message);
    return jsonResponse(request, { error: info.message }, info.status);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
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
            const lines = block.split(/\r?\n/);
            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line.startsWith('data:')) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr || jsonStr === '[DONE]') continue;
              try {
                const evt = JSON.parse(jsonStr);
                const text = extractDeltaText(evt);
                if (text) send({ type: 'delta', text });
              } catch {
                // Ignore partial/keepalive SSE frames
              }
            }
          }
        }
        send({ type: 'done' });
      } catch (err) {
        const info = friendlyAiError(err?.httpStatus || 502, err?.message);
        send({ type: 'error', error: info.message });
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
