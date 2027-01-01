import { callGeminiJson, friendlyAiError, getGeminiKeyPool, jsonResponse, optionsResponse } from '../_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'POST, OPTIONS');
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: 'Invalid JSON request body.' }, 400);
  }

  const questions = Array.isArray(body?.questions) ? body.questions : [];
  const answers = body?.answers && typeof body.answers === 'object' ? body.answers : {};
  const subject = String(body?.subject || 'General').slice(0, 80);
  const classLevel = String(body?.classLevel || 'Class 10').slice(0, 40);

  if (questions.length === 0) {
    return jsonResponse(request, { error: 'No test questions supplied for evaluation.' }, 400);
  }

  const results = [];
  const openEnded = [];

  for (const q of questions) {
    const id = String(q?.id || '');
    const type = String(q?.type || 'mcq');
    const maxMarks = Math.max(1, Math.min(10, Number(q?.marks) || 1));
    const subtopic = String(q?.subtopic || 'Core concept').slice(0, 80);
    const explanation = String(q?.explanation || '');
    const rawAns = answers[id];

    if (type === 'mcq') {
      const picked = typeof rawAns === 'number' ? rawAns : -1;
      const correctIdx = typeof q?.correctIndex === 'number' ? q.correctIndex : -2;
      const ok = picked === correctIdx;
      const options = Array.isArray(q?.options) ? q.options : [];
      results.push({
        id,
        type,
        subtopic,
        marksAwarded: ok ? maxMarks : 0,
        maxMarks,
        isCorrect: ok,
        feedback: ok ? 'Correct choice.' : picked < 0 ? 'Not answered.' : `Incorrect. Correct answer: ${options[correctIdx] ?? 'N/A'}.`,
        explanation,
        studentAnswer: picked >= 0 ? String(options[picked] ?? '') : '',
      });
    } else if (type === 'true_false') {
      const pickedBool = typeof rawAns === 'boolean' ? rawAns : null;
      const ok = pickedBool !== null && pickedBool === Boolean(q?.correctBoolean);
      results.push({
        id,
        type,
        subtopic,
        marksAwarded: ok ? maxMarks : 0,
        maxMarks,
        isCorrect: ok,
        feedback: ok ? 'Correct.' : pickedBool === null ? 'Not answered.' : `Incorrect. Correct answer: ${q?.correctBoolean ? 'True' : 'False'}.`,
        explanation,
        studentAnswer: pickedBool === null ? '' : pickedBool ? 'True' : 'False',
      });
    } else {
      const textAns = String(rawAns || '').trim();
      if (!textAns) {
        results.push({
          id,
          type,
          subtopic,
          marksAwarded: 0,
          maxMarks,
          isCorrect: false,
          feedback: 'Not answered.',
          explanation,
          studentAnswer: '',
        });
      } else {
        openEnded.push({
          id,
          type,
          prompt: String(q?.prompt || ''),
          maxMarks,
          expectedKeyPoints: Array.isArray(q?.expectedKeyPoints) ? q.expectedKeyPoints : [],
          studentAnswer: textAns.slice(0, 2000),
          explanation,
          subtopic,
        });
      }
    }
  }

  if (openEnded.length > 0 && getGeminiKeyPool(env).length > 0) {
    try {
      const graded = await callGeminiJson(env, {
        input: `Grade each student response fairly for ${classLevel} ${subject}:\n${JSON.stringify(
          openEnded.map((q) => ({
            id: q.id,
            question: q.prompt,
            maxMarks: q.maxMarks,
            expectedKeyPoints: q.expectedKeyPoints,
            studentAnswer: q.studentAnswer,
          })),
        )}`,
        system_instruction: 'Return JSON with grades array matching each question id, marksAwarded (0..maxMarks), and concise constructive feedback.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              grades: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    marksAwarded: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['id', 'marksAwarded', 'feedback'],
                },
              },
            },
            required: ['grades'],
          },
        },
      });
      const gradeMap = new Map((graded?.grades || []).map((g) => [String(g.id), g]));
      for (const q of openEnded) {
        const g = gradeMap.get(q.id);
        const marks = Math.max(0, Math.min(q.maxMarks, Number(g?.marksAwarded) || 0));
        results.push({
          id: q.id,
          type: q.type,
          subtopic: q.subtopic,
          marksAwarded: marks,
          maxMarks: q.maxMarks,
          isCorrect: marks >= q.maxMarks * 0.7,
          feedback: g?.feedback || 'Reviewed against key points.',
          explanation: q.explanation,
          studentAnswer: q.studentAnswer,
        });
      }
    } catch (err) {
      const info = friendlyAiError(err?.httpStatus || 502, err?.message);
      for (const q of openEnded) {
        results.push({
          id: q.id,
          type: q.type,
          subtopic: q.subtopic,
          marksAwarded: 0,
          maxMarks: q.maxMarks,
          isCorrect: false,
          feedback: `Written response could not be AI-graded right now: ${info.message}`,
          explanation: q.explanation,
          studentAnswer: q.studentAnswer,
        });
      }
    }
  } else {
    for (const q of openEnded) {
      results.push({
        id: q.id,
        type: q.type,
        subtopic: q.subtopic,
        marksAwarded: 0,
        maxMarks: q.maxMarks,
        isCorrect: false,
        feedback: 'AI grading is unavailable right now. Compare your answer with the explanation below.',
        explanation: q.explanation,
        studentAnswer: q.studentAnswer,
      });
    }
  }

  const totalScore = results.reduce((s, r) => s + r.marksAwarded, 0);
  const totalMarks = results.reduce((s, r) => s + r.maxMarks, 0);
  const percent = totalMarks > 0 ? Math.round((totalScore / totalMarks) * 100) : 0;

  const topicAgg = new Map();
  for (const r of results) {
    const cur = topicAgg.get(r.subtopic) || { earned: 0, max: 0 };
    cur.earned += r.marksAwarded;
    cur.max += r.maxMarks;
    topicAgg.set(r.subtopic, cur);
  }
  const weakTopics = [];
  for (const [subtopic, v] of topicAgg) {
    if (v.max > 0 && v.earned / v.max < 0.7) {
      weakTopics.push({ subtopic, accuracyPercent: Math.round((v.earned / v.max) * 100) });
    }
  }

  return jsonResponse(
    request,
    {
      totalScore,
      totalMarks,
      percent,
      correctCount: results.filter((r) => r.isCorrect).length,
      wrongCount: results.filter((r) => !r.isCorrect && r.studentAnswer).length,
      unansweredCount: results.filter((r) => !r.studentAnswer).length,
      results,
      weakTopics,
      recommendation:
        percent >= 80
          ? 'Strong grasp of this chapter. Try a higher difficulty set next.'
          : weakTopics.length > 0
            ? `Review ${weakTopics.map((w) => w.subtopic).join(', ')} in Learning Studio and re-test.`
            : 'Review the explanations below and practice a few more questions.',
    },
    200,
  );
}
