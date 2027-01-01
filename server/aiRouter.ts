import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';

export type FailureCategory =
  | 'quota'
  | 'rate_limit'
  | 'auth'
  | 'timeout'
  | 'network'
  | 'server'
  | 'bad_request'
  | 'unknown';

export type AiTask = 'studio' | 'tutor' | 'mock_generate' | 'mock_evaluate' | 'legacy';

export interface AiMeta {
  provider: string;
  model: string;
  latencyMs: number;
  failoversUsed: number;
}

export interface AiErrorLogEntry {
  id: string;
  timestamp: string;
  task: string;
  provider: string;
  model: string;
  category: FailureCategory;
  statusHint: string;
}

interface KeySlotState {
  cooldownUntil: number;
  consecutiveFailures: number;
  lastFailureReason: FailureCategory | null;
  successCount: number;
  failureCount: number;
}

interface ProviderStat {
  requests: number;
  successes: number;
  failures: number;
  failovers: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastFailureCategory: FailureCategory | null;
}

const keySlotStates = new Map<string, KeySlotState>();
const geminiClients = new Map<string, GoogleGenAI>();
const geminiV1BetaClients = new Map<string, GoogleGenAI>();
const providerStats = new Map<string, ProviderStat>();
const errorLogRing: AiErrorLogEntry[] = [];
const inFlightRequests = new Set<string>();

let roundRobinCursor = 0;
let poolTotalRequests = 0;
let poolTotalFailovers = 0;
let poolTotalFailures = 0;
let lastGoodKey: string | null = null;
let lastGoodModel: string | null = null;

function prioritizeLastGood<T extends { key: string }>(entries: T[], modelName: string): T[] {
  if (!lastGoodKey || lastGoodModel !== modelName) return entries;
  const idx = entries.findIndex((e) => e.key === lastGoodKey);
  if (idx <= 0) return entries;
  return [entries[idx], ...entries.slice(0, idx), ...entries.slice(idx + 1)];
}

function getOrderedModels(defaultModels: readonly string[]): readonly string[] {
  if (!lastGoodModel || !defaultModels.includes(lastGoodModel)) return defaultModels;
  return [lastGoodModel, ...defaultModels.filter((m) => m !== lastGoodModel)];
}

function recordProviderStat(
  provider: string,
  outcome: 'success' | 'failure' | 'failover',
  category?: FailureCategory,
) {
  let stat = providerStats.get(provider);
  if (!stat) {
    stat = {
      requests: 0,
      successes: 0,
      failures: 0,
      failovers: 0,
      lastSuccessAt: null,
      lastFailureAt: null,
      lastFailureCategory: null,
    };
    providerStats.set(provider, stat);
  }
  const nowIso = new Date().toISOString();
  if (outcome === 'success') {
    stat.requests += 1;
    stat.successes += 1;
    stat.lastSuccessAt = nowIso;
  } else if (outcome === 'failure') {
    stat.requests += 1;
    stat.failures += 1;
    stat.lastFailureAt = nowIso;
    stat.lastFailureCategory = category ?? 'unknown';
  } else {
    stat.failovers += 1;
  }
}

function logAiError(
  task: string,
  provider: string,
  model: string,
  category: FailureCategory,
  statusHint: string,
) {
  // Never log API keys, raw headers, or user prompts/content.
  errorLogRing.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    task: task.slice(0, 60),
    provider,
    model,
    category,
    statusHint: statusHint.slice(0, 120),
  });
  if (errorLogRing.length > 100) {
    errorLogRing.length = 100;
  }
}

function splitKeyList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter((k) => k.length > 0 && k !== 'MY_GEMINI_API_KEY');
}

export function discoverGeminiKeys(): string[] {
  const orderedNames = Object.keys(process.env)
    .filter((name) => /^(?:[A-Z0-9]+_)?(?:GEMINI|GOOGLE|GENAI)(?:_AI)?(?:_?API)?_?KEYS?(?:_?\d+)?$/i.test(name))
    .sort((a, b) => {
      const rank = (n: string) => {
        const up = n.toUpperCase();
        if (up === 'GEMINI_API_KEY') return 0;
        if (up === 'GEMINI_API_KEYS') return 1;
        return 2;
      };
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.localeCompare(b, undefined, { numeric: true });
    });

  const seen = new Set<string>();
  const keys: string[] = [];
  for (const name of orderedNames) {
    for (const candidate of splitKeyList(process.env[name])) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        keys.push(candidate);
      }
    }
  }
  return keys;
}

function getOptionalExternalProvider(): {
  id: 'groq' | 'openrouter' | 'openai';
  apiKey: string;
  endpoint: string;
  model: string;
}[] {
  const adapters: {
    id: 'groq' | 'openrouter' | 'openai';
    apiKey: string;
    endpoint: string;
    model: string;
  }[] = [];

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    adapters.push({
      id: 'groq',
      apiKey: groqKey,
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    adapters.push({
      id: 'openrouter',
      apiKey: openRouterKey,
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash',
    });
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (openAiKey) {
    adapters.push({
      id: 'openai',
      apiKey: openAiKey,
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    });
  }

  return adapters;
}

const TEXT_MODEL_CHAIN = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;

function getSlotState(key: string, model = 'default'): KeySlotState {
  const cacheKey = `${key}::${model}`;
  let state = keySlotStates.get(cacheKey);
  if (!state) {
    state = {
      cooldownUntil: 0,
      consecutiveFailures: 0,
      lastFailureReason: null,
      successCount: 0,
      failureCount: 0,
    };
    keySlotStates.set(cacheKey, state);
  }
  return state;
}

function getGeminiClient(key: string, apiVersion?: 'v1beta'): GoogleGenAI {
  const cache = apiVersion === 'v1beta' ? geminiV1BetaClients : geminiClients;
  let client = cache.get(key);
  if (!client) {
    client = new GoogleGenAI({
      apiKey: key,
      ...(apiVersion ? { apiVersion } : {}),
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 60_000,
        retryOptions: { attempts: 1 },
      },
    });
    cache.set(key, client);
  }
  return client;
}

export function classifyAiError(err: unknown): {
  category: FailureCategory;
  retryable: boolean;
  cooldownMs: number;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const msg = raw.toLowerCase();

  if (msg.includes('ai_attempt_timeout') || msg.includes('gemini_attempt_timeout') || msg.includes('deadline_exceeded') || msg.includes('aborted')) {
    return { category: 'timeout', retryable: true, cooldownMs: 20 * 1000 };
  }
  if (
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('unauthenticated') ||
    msg.includes('401') ||
    msg.includes('403')
  ) {
    return { category: 'auth', retryable: true, cooldownMs: 30 * 60 * 1000 };
  }
  if (msg.includes('resource_exhausted') || msg.includes('429') || msg.includes('quota')) {
    const isHardQuota = msg.includes('quota') || msg.includes('daily') || msg.includes('limit');
    return {
      category: isHardQuota ? 'quota' : 'rate_limit',
      retryable: true,
      cooldownMs: isHardQuota ? 10 * 60 * 1000 : 45 * 1000,
    };
  }
  if (
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('internal')
  ) {
    return { category: 'server', retryable: true, cooldownMs: 20 * 1000 };
  }
  if (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('network')
  ) {
    return { category: 'network', retryable: true, cooldownMs: 15 * 1000 };
  }
  if (msg.includes('invalid_argument') || msg.includes('400')) {
    return { category: 'bad_request', retryable: false, cooldownMs: 0 };
  }
  return { category: 'unknown', retryable: true, cooldownMs: 15 * 1000 };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`AI_ATTEMPT_TIMEOUT after ${timeoutMs}ms`));
    }, timeoutMs);
    promise
      .then((value) => resolve(value))
      .catch((err) => reject(err))
      .finally(() => clearTimeout(timer));
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function acquireInFlightLock(fingerprint: string): boolean {
  if (inFlightRequests.has(fingerprint)) return false;
  inFlightRequests.add(fingerprint);
  return true;
}

export function releaseInFlightLock(fingerprint: string) {
  inFlightRequests.delete(fingerprint);
}

export function createRequestFingerprint(scope: string, keyParts: (string | number | boolean | undefined)[]): string {
  const hash = crypto.createHash('sha256');
  hash.update(scope);
  hash.update('|');
  for (const part of keyParts) {
    hash.update(String(part ?? ''));
    hash.update('|');
  }
  return hash.digest('hex').slice(0, 32);
}

export async function runWithGeminiFailover<T>(
  operation: (ai: GoogleGenAI, model: string, signal: AbortSignal) => Promise<T>,
  options: { apiVersion?: 'v1beta'; timeoutMs?: number; label: string; models?: readonly string[] },
): Promise<{ result: T; meta: AiMeta }> {
  const keys = discoverGeminiKeys();
  if (keys.length === 0) {
    throw new Error('GEMINI_API_KEY is missing. Please configure an AI provider in Settings > Secrets.');
  }

  poolTotalRequests += 1;
  const startedAt = Date.now();
  const baseModels =
    options.models && options.models.length > 0
      ? options.models
      : options.apiVersion === 'v1beta'
        ? (['gemini-3.8-flash-tts'] as const)
        : TEXT_MODEL_CHAIN;
  const models = getOrderedModels(baseModels);

  const timeoutMs = options.timeoutMs ?? (options.apiVersion === 'v1beta' ? 45_000 : 18_000);
  let lastErr: unknown;
  let failoversUsed = 0;

  for (let mIdx = 0; mIdx < models.length; mIdx += 1) {
    const modelName = models[mIdx];
    const now = Date.now();
    const startIdx = roundRobinCursor % keys.length;
    roundRobinCursor = (roundRobinCursor + 1) % keys.length;

    const ordered = keys.map((_, offset) => {
      const slotIndex = (startIdx + offset) % keys.length;
      const key = keys[slotIndex];
      const state = getSlotState(key, modelName);
      return { slotIndex, key, state };
    });

    const healthy = prioritizeLastGood(
      ordered.filter((entry) => entry.state.cooldownUntil <= now),
      modelName,
    );
    const attemptOrder =
      healthy.length > 0
        ? healthy
        : mIdx < models.length - 1
          ? []
          : ordered.sort((a, b) => a.state.cooldownUntil - b.state.cooldownUntil).slice(0, 1);

    for (let i = 0; i < attemptOrder.length; i += 1) {
      const { slotIndex, key, state } = attemptOrder[i];
      const attemptController = new AbortController();
      const attemptTimer = setTimeout(() => attemptController.abort(), timeoutMs);
      try {
        const client = getGeminiClient(key, options.apiVersion);
        const result = await withTimeout(operation(client, modelName, attemptController.signal), timeoutMs + 500);
        clearTimeout(attemptTimer);
        state.cooldownUntil = 0;
        state.consecutiveFailures = 0;
        state.lastFailureReason = null;
        state.successCount += 1;
        if (!options.apiVersion) {
          lastGoodKey = key;
          lastGoodModel = modelName;
        }
        recordProviderStat('gemini', 'success');
        return {
          result,
          meta: {
            provider: `gemini-key-${slotIndex + 1}`,
            model: modelName,
            latencyMs: Date.now() - startedAt,
            failoversUsed,
          },
        };
      } catch (err) {
        clearTimeout(attemptTimer);
        lastErr = err;
        const classified = classifyAiError(err);
        state.failureCount += 1;
        state.consecutiveFailures += 1;
        state.lastFailureReason = classified.category;

        logAiError(
          options.label,
          `gemini-key-${slotIndex + 1}`,
          modelName,
          classified.category,
          `Attempt ${i + 1}/${attemptOrder.length} on ${modelName} failed (${classified.category})`,
        );

        if (!classified.retryable) {
          poolTotalFailures += 1;
          recordProviderStat('gemini', 'failure', classified.category);
          throw err;
        }

        const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
        const isDailyQuota = errMsg.includes('per day') || errMsg.includes('requests per day');
        const backoffMultiplier = Math.min(4, Math.max(1, state.consecutiveFailures));
        const cooldownMs = isDailyQuota
          ? 60 * 60 * 1000
          : Math.min(30 * 60 * 1000, classified.cooldownMs * backoffMultiplier);
        state.cooldownUntil = Date.now() + cooldownMs;

        failoversUsed += 1;
        poolTotalFailovers += 1;
        recordProviderStat('gemini', 'failover', classified.category);
        console.warn(
          `[AI Router] ${options.label}: slot #${slotIndex + 1}/${keys.length} (${modelName}) hit ${classified.category}; rotating.`,
        );
        if (i < attemptOrder.length - 1) {
          await waitMs(60);
        }
      }
    }
  }

  poolTotalFailures += 1;
  recordProviderStat('gemini', 'failure', classifyAiError(lastErr).category);
  throw lastErr ?? new Error('ALL_GEMINI_KEYS_FAILED');
}

async function callOpenAiCompatibleJson(
  adapter: { id: 'groq' | 'openrouter' | 'openai'; apiKey: string; endpoint: string; model: string },
  options: {
    systemInstruction: string;
    prompt: string;
    jsonMode: boolean;
    timeoutMs: number;
    label: string;
  },
): Promise<{ text: string; meta: AiMeta }> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const resp = await fetch(adapter.endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${adapter.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: adapter.model,
        messages: [
          { role: 'system', content: options.systemInstruction },
          { role: 'user', content: options.prompt },
        ],
        ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {}),
        temperature: 0.4,
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP_${resp.status} from ${adapter.id}`);
    }
    const data = (await resp.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error(`Empty response from ${adapter.id}`);
    recordProviderStat(adapter.id, 'success');
    return {
      text,
      meta: {
        provider: adapter.id,
        model: adapter.model,
        latencyMs: Date.now() - startedAt,
        failoversUsed: 1,
      },
    };
  } catch (err) {
    const classified = classifyAiError(err);
    recordProviderStat(adapter.id, 'failure', classified.category);
    logAiError(options.label, adapter.id, adapter.model, classified.category, 'Fallback provider attempt failed');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredJson<T>(options: {
  label: string;
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  imagePart?: { mime_type: string; data: string } | null;
  timeoutMs?: number;
}): Promise<{ data: T; meta: AiMeta }> {
  const timeoutMs = options.timeoutMs ?? 28_000;
  let lastError: unknown;

  const input = options.imagePart
    ? [
        { type: 'image' as const, mime_type: options.imagePart.mime_type, data: options.imagePart.data },
        { type: 'text' as const, text: options.prompt },
      ]
    : options.prompt;

  // Provider A: Gemini multi-key & model failover pool
  if (discoverGeminiKeys().length > 0) {
    try {
      const { result, meta } = await runWithGeminiFailover(
        (ai, model, signal) =>
          ai.interactions.create(
            {
              model,
              input,
              system_instruction: options.systemInstruction,
              generation_config: { thinking_level: 'low' },
              store: false,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: options.schema,
              },
            },
            { maxRetries: 0, signal },
          ),
        { label: options.label, timeoutMs },
      );

      const raw = result.output_text?.trim();
      if (!raw) throw new Error('Empty JSON response received from AI provider.');
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      return { data: JSON.parse(cleaned) as T, meta };
    } catch (err) {
      lastError = err;
    }
  }

  // Providers B/C: Optional env-configured OpenAI-compatible fallbacks (Groq / OpenRouter / OpenAI)
  const fallbacks = getOptionalExternalProvider();
  for (const adapter of fallbacks) {
    try {
      poolTotalFailovers += 1;
      const { text, meta } = await callOpenAiCompatibleJson(adapter, {
        systemInstruction: `${options.systemInstruction}\nReturn ONLY valid JSON matching this schema: ${JSON.stringify(options.schema)}`,
        prompt: options.prompt,
        jsonMode: true,
        timeoutMs: Math.min(30_000, timeoutMs),
        label: options.label,
      });
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      return { data: JSON.parse(cleaned) as T, meta };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error('No AI provider is configured. Please add GEMINI_API_KEY in Settings > Secrets.');
}

export async function generatePlainText(options: {
  label: string;
  systemInstruction: string;
  prompt: string;
  timeoutMs?: number;
}): Promise<{ text: string; meta: AiMeta }> {
  const timeoutMs = options.timeoutMs ?? 28_000;
  let lastError: unknown;

  if (discoverGeminiKeys().length > 0) {
    try {
      const { result, meta } = await runWithGeminiFailover(
        (ai, model, signal) =>
          ai.interactions.create(
            {
              model,
              input: options.prompt,
              system_instruction: options.systemInstruction,
              generation_config: { thinking_level: 'low' },
              store: false,
            },
            { maxRetries: 0, signal },
          ),
        { label: options.label, timeoutMs },
      );
      const text = result.output_text?.trim();
      if (!text) throw new Error('Empty response received from AI provider.');
      return { text, meta };
    } catch (err) {
      lastError = err;
    }
  }

  for (const adapter of getOptionalExternalProvider()) {
    try {
      poolTotalFailovers += 1;
      return await callOpenAiCompatibleJson(adapter, {
        systemInstruction: options.systemInstruction,
        prompt: options.prompt,
        jsonMode: false,
        timeoutMs: Math.min(30_000, timeoutMs),
        label: options.label,
      });
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error('No AI provider is configured. Please add GEMINI_API_KEY in Settings > Secrets.');
}

export interface StreamCallbacks {
  onDelta: (text: string) => void;
  signal?: AbortSignal;
}

export async function streamTutorReply(options: {
  label: string;
  systemInstruction: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  imagePart?: { mime_type: string; data: string } | null;
  callbacks: StreamCallbacks;
  timeoutMs?: number;
}): Promise<AiMeta> {
  const startedAt = Date.now();
  const keys = discoverGeminiKeys();
  const connectTimeoutMs = Math.min(8_000, options.timeoutMs ?? 8_000);

  // Build clean multi-turn transcript prompt for stateless Interactions API streaming
  const formattedInput =
    options.messages.length > 0
      ? options.messages
          .map((m) => `${m.role === 'user' ? 'Student' : 'Gyanzy Tutor'}: ${m.content}`)
          .join('\n\n')
          .concat('\n\nGyanzy Tutor:')
      : 'Please help me analyze this attached image step by step.';

  const input = options.imagePart
    ? [
        { type: 'image' as const, mime_type: options.imagePart.mime_type, data: options.imagePart.data },
        { type: 'text' as const, text: formattedInput },
      ]
    : formattedInput;

  let lastErr: unknown;
  let failoversUsed = 0;

  if (keys.length > 0) {
    poolTotalRequests += 1;
    const models = getOrderedModels(TEXT_MODEL_CHAIN);

    for (let mIdx = 0; mIdx < models.length; mIdx += 1) {
      const modelName = models[mIdx];
      const now = Date.now();
      const startIdx = roundRobinCursor % keys.length;
      roundRobinCursor = (roundRobinCursor + 1) % keys.length;

      const ordered = keys.map((_, offset) => {
        const slotIndex = (startIdx + offset) % keys.length;
        return { slotIndex, key: keys[slotIndex], state: getSlotState(keys[slotIndex], modelName) };
      });
      const healthy = prioritizeLastGood(
        ordered.filter((e) => e.state.cooldownUntil <= now),
        modelName,
      );
      const attemptOrder =
        healthy.length > 0
          ? healthy
          : mIdx < models.length - 1
            ? []
            : ordered.sort((a, b) => a.state.cooldownUntil - b.state.cooldownUntil).slice(0, 1);

      for (let i = 0; i < attemptOrder.length; i += 1) {
        if (options.callbacks.signal?.aborted) {
          return { provider: 'cancelled', model: modelName, latencyMs: Date.now() - startedAt, failoversUsed };
        }

        const { slotIndex, key, state } = attemptOrder[i];
        let emittedAny = false;
        const attemptController = new AbortController();
        const onOuterAbort = () => attemptController.abort();
        options.callbacks.signal?.addEventListener('abort', onOuterAbort, { once: true });
        const connectTimer = setTimeout(() => {
          if (!emittedAny) attemptController.abort();
        }, connectTimeoutMs);

        try {
          const ai = getGeminiClient(key);
          const stream = await withTimeout(
            ai.interactions.create(
              {
                model: modelName,
                input,
                system_instruction: options.systemInstruction,
                generation_config: { thinking_level: 'low' },
                store: false,
                stream: true,
              },
              { maxRetries: 0, signal: attemptController.signal },
            ) as Promise<AsyncIterable<Record<string, unknown>>>,
            connectTimeoutMs + 500,
          );

          for await (const rawChunk of stream) {
            if (options.callbacks.signal?.aborted) {
              return {
                provider: `gemini-key-${slotIndex + 1}`,
                model: modelName,
                latencyMs: Date.now() - startedAt,
                failoversUsed,
              };
            }
            const deltaObj = rawChunk?.delta as { type?: string; text?: string } | undefined;
            const eventType = rawChunk?.event_type;
            const textPiece =
              (eventType === 'step.delta' || eventType === 'content.delta') &&
              deltaObj?.type === 'text' &&
              typeof deltaObj.text === 'string'
                ? deltaObj.text
                : deltaObj?.type === 'text' && typeof deltaObj.text === 'string'
                  ? deltaObj.text
                  : typeof rawChunk?.output_text === 'string' && !emittedAny
                    ? rawChunk.output_text
                    : '';

            if (textPiece) {
              if (!emittedAny) clearTimeout(connectTimer);
              emittedAny = true;
              options.callbacks.onDelta(textPiece);
            }
          }

          clearTimeout(connectTimer);
          if (!emittedAny) {
            throw new Error('Empty stream received from AI provider.');
          }

          state.cooldownUntil = 0;
          state.consecutiveFailures = 0;
          state.lastFailureReason = null;
          state.successCount += 1;
          lastGoodKey = key;
          lastGoodModel = modelName;
          recordProviderStat('gemini', 'success');

          return {
            provider: `gemini-key-${slotIndex + 1}`,
            model: modelName,
            latencyMs: Date.now() - startedAt,
            failoversUsed,
          };
        } catch (err) {
          clearTimeout(connectTimer);
          if (options.callbacks.signal?.aborted) {
            return { provider: 'cancelled', model: modelName, latencyMs: Date.now() - startedAt, failoversUsed };
          }
          // If partial content was already streamed to the student, do not silently switch providers mid-sentence
          if (emittedAny) {
            throw err;
          }
          lastErr = err;
          const classified = classifyAiError(err);
          state.failureCount += 1;
          state.consecutiveFailures += 1;
          state.lastFailureReason = classified.category;
          logAiError(
            options.label,
            `gemini-key-${slotIndex + 1}`,
            modelName,
            classified.category,
            `Stream attempt failed on ${modelName} (${classified.category})`,
          );

          const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
          const isDailyQuota = errMsg.includes('per day') || errMsg.includes('requests per day');
          const cooldownMs = isDailyQuota
            ? 60 * 60 * 1000
            : Math.min(30 * 60 * 1000, classified.cooldownMs * Math.min(4, state.consecutiveFailures));
          state.cooldownUntil = Date.now() + cooldownMs;

          failoversUsed += 1;
          poolTotalFailovers += 1;
          recordProviderStat('gemini', 'failover', classified.category);
          console.warn(
            `[AI Router] ${options.label}: stream slot #${slotIndex + 1}/${keys.length} (${modelName}) hit ${classified.category}; rotating.`,
          );
          if (i < attemptOrder.length - 1) {
            await waitMs(60);
          }
        } finally {
          clearTimeout(connectTimer);
          options.callbacks.signal?.removeEventListener('abort', onOuterAbort);
        }
      }
    }
  }

  // Fallback to non-streaming external providers (sent cleanly as SSE delta chunks)
  for (const adapter of getOptionalExternalProvider()) {
    if (options.callbacks.signal?.aborted) break;
    try {
      poolTotalFailovers += 1;
      const { text, meta } = await callOpenAiCompatibleJson(adapter, {
        systemInstruction: options.systemInstruction,
        prompt: formattedInput,
        jsonMode: false,
        timeoutMs: 35_000,
        label: options.label,
      });
      options.callbacks.onDelta(text);
      return meta;
    } catch (err) {
      lastErr = err;
    }
  }

  poolTotalFailures += 1;
  recordProviderStat('gemini', 'failure', classifyAiError(lastErr).category);
  throw lastErr ?? new Error('No AI provider is configured. Please add GEMINI_API_KEY in Settings > Secrets.');
}

export function getAiPoolTelemetry() {
  const keys = discoverGeminiKeys();
  const now = Date.now();
  let healthyKeys = 0;
  let cooldownKeys = 0;
  for (const key of keys) {
    const anyHealthy = TEXT_MODEL_CHAIN.some((m) => {
      const state = keySlotStates.get(`${key}::${m}`);
      return !state || state.cooldownUntil <= now;
    });
    if (anyHealthy) healthyKeys += 1;
    else cooldownKeys += 1;
  }

  const externalProviders = getOptionalExternalProvider().map((p) => ({
    id: p.id,
    model: p.model,
    configured: true,
    stats: providerStats.get(p.id) || null,
  }));

  return {
    totalKeys: keys.length,
    healthyKeys,
    cooldownKeys,
    totalRequests: poolTotalRequests,
    totalFailovers: poolTotalFailovers,
    totalFailures: poolTotalFailures,
    autoFailoverEnabled: true,
    imageGenerationConfigured: Boolean(process.env.GYANZY_IMAGE_PROVIDER?.trim()),
    providers: [
      {
        id: 'gemini',
        model: TEXT_MODEL_CHAIN.join(' -> '),
        configured: keys.length > 0,
        keyCount: keys.length,
        healthyKeys,
        stats: providerStats.get('gemini') || null,
      },
      ...externalProviders,
    ],
  };
}

export function getRecentAiErrors(): AiErrorLogEntry[] {
  return [...errorLogRing];
}

export function formatAiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (msg.includes('GEMINI_API_KEY is missing') || msg.includes('No AI provider is configured')) {
    return { status: 503, message: 'No AI provider is configured yet. Please check Settings > Secrets.' };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return { status: 403, message: 'Configured AI credentials were rejected. Check server secret keys.' };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return { status: 429, message: 'All configured AI providers hit rate or quota limits. Please retry shortly.' };
  }
  if (lower.includes('ai_attempt_timeout') || lower.includes('gemini_attempt_timeout') || lower.includes('deadline_exceeded')) {
    return { status: 504, message: 'The AI service took too long to reply. Please retry with a shorter topic or prompt.' };
  }
  return { status: 502, message: 'Could not reach an available AI provider right now. Please try again.' };
}
