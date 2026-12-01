import { IMPACT_LEVELS, SCOPE_STATUSES, isValidCategory } from '../domain/categories.js';

const clean = (v, max) => {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  if (!s || s.toLowerCase() === 'null' || s === '-') return null;
  return s.slice(0, max);
};

/**
 * Validates and sanitizes the model output. Never trusts the model:
 * unknown categories → null, unknown enums → null/unknown, lengths are bounded.
 */
export function validateAiResult(raw, reportType) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('AI result is not an object');
  }
  const scopeStatus = SCOPE_STATUSES.includes(raw.scopeStatus) ? raw.scopeStatus : 'unclear';
  const categoryCode =
    typeof raw.categoryCode === 'string' && isValidCategory(reportType, raw.categoryCode) ? raw.categoryCode : null;
  const impactLevel = IMPACT_LEVELS.includes(raw.impactLevel) ? raw.impactLevel : null;
  const summary = clean(raw.summary, 500);
  if (!summary) throw new Error('AI result missing summary');

  return {
    scopeStatus,
    categoryCode,
    summary,
    location: clean(raw.location, 255),
    affectedService: clean(raw.affectedService, 150),
    durationText: clean(raw.durationText, 100),
    impactLevel,
    reviewNote: clean(raw.reviewNote, 300),
  };
}
