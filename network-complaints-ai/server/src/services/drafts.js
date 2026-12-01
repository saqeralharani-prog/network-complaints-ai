import { query } from '../db/pool.js';
import { config } from '../config.js';
import { randomToken, sha256 } from '../utils/crypto.js';
import { analyzeReport } from '../ai/groqClient.js';

export async function createAnalyzedDraft({ reportType, description }) {
  const { result, modelId, latencyMs } = await analyzeReport(reportType, description);
  const token = randomToken();
  const { rows } = await query(
    `INSERT INTO report_drafts (token_hash, report_type, description, ai_result, model_id, prompt_version, latency_ms, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7, now() + ($8 || ' minutes')::interval)
     RETURNING id, expires_at`,
    [sha256(token), reportType, description, result, modelId, config.promptVersion, latencyMs, String(config.draftTtlMinutes)],
  );
  return { draftId: rows[0].id, draftToken: token, expiresAt: rows[0].expires_at, analysis: result };
}
