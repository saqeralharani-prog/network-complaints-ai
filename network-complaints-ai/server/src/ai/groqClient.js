import { config } from '../config.js';
import { buildMessages, buildSchema } from './prompt.js';
import { validateAiResult } from './validator.js';
import { AppError } from '../utils/errors.js';

export function isAiConfigured() {
  return Boolean(config.groq.apiKey);
}

async function callGroq(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.groq.timeoutMs);
  try {
    const res = await fetch(`${config.groq.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.groq.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    return { status: res.status, ok: res.ok, text };
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(content) {
  if (!content) throw new Error('empty content');
  try {
    return JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('no JSON found');
    return JSON.parse(m[0]);
  }
}

/**
 * Sends ONLY reportType + description to Groq (never name/phone).
 * Uses strict json_schema; falls back to json_object mode when the model rejects the schema.
 */
export async function analyzeReport(reportType, description) {
  if (!isAiConfigured()) {
    throw new AppError(503, 'ai_unavailable', 'خدمة التحليل الذكي غير مفعّلة حاليًا. يمكنك تعبئة الحقول يدويًا.');
  }
  const messages = buildMessages(reportType, description);
  const base = { model: config.groq.model, messages, temperature: 0.1, max_completion_tokens: 800 };
  const started = Date.now();

  let attempt;
  try {
    attempt = await callGroq({
      ...base,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'network_report_analysis_v2', strict: true, schema: buildSchema(reportType) },
      },
    });
    if (attempt.status === 400) {
      // Model may not support strict structured outputs → best-effort JSON mode
      attempt = await callGroq({
        ...base,
        messages: [
          ...messages,
          { role: 'system', content: `أعد JSON فقط بالمفاتيح: ${buildSchema(reportType).required.join(', ')}` },
        ],
        response_format: { type: 'json_object' },
      });
    }
  } catch (err) {
    const timeout = err?.name === 'AbortError';
    console.error('[ai] request failed:', timeout ? 'timeout' : err.message);
    throw new AppError(
      503,
      'ai_unavailable',
      timeout ? 'استغرق التحليل وقتًا أطول من المتوقع. حاول مجددًا أو عبّئ الحقول يدويًا.' : 'تعذر الاتصال بخدمة التحليل الذكي.',
    );
  }

  if (!attempt.ok) {
    console.error(`[ai] Groq error [${attempt.status}]: ${attempt.text.slice(0, 500)}`);
    const msg =
      attempt.status === 429
        ? 'خدمة التحليل مشغولة حاليًا. انتظر قليلًا ثم أعد المحاولة، أو عبّئ الحقول يدويًا.'
        : 'تعذر تحليل البلاغ حاليًا. يمكنك إعادة المحاولة أو التعبئة اليدوية.';
    throw new AppError(503, 'ai_unavailable', msg);
  }

  try {
    const data = JSON.parse(attempt.text);
    const content = data?.choices?.[0]?.message?.content;
    const result = validateAiResult(extractJson(content), reportType);
    return { result, modelId: data?.model || config.groq.model, latencyMs: Date.now() - started };
  } catch (err) {
    console.error('[ai] invalid response:', err.message);
    throw new AppError(502, 'ai_invalid_response', 'أعاد الذكاء الاصطناعي نتيجة غير صالحة. أعد المحاولة أو عبّئ الحقول يدويًا.');
  }
}
