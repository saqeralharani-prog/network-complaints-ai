import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLocation } from '../src/utils/location.js';
import { canTransition, allowedNextStatuses } from '../src/domain/status.js';
import { isValidCategory } from '../src/domain/categories.js';
import { validateAiResult } from '../src/ai/validator.js';

test('location: Arabic-Indic digits and spacing are unified', () => {
  assert.equal(normalizeLocation('معمل ٢٠٣'), normalizeLocation('معمل  203'));
  assert.equal(normalizeLocation('  '), null);
  assert.equal(normalizeLocation(null), null);
});

test('location: different names are NOT merged', () => {
  assert.notEqual(normalizeLocation('معمل الحاسب 203'), normalizeLocation('معمل 203'));
});

test('status workflow follows submitted → under_review → in_progress → completed → closed', () => {
  assert.ok(canTransition('submitted', 'under_review'));
  assert.ok(canTransition('under_review', 'in_progress'));
  assert.ok(canTransition('in_progress', 'completed'));
  assert.ok(canTransition('completed', 'closed'));
  assert.equal(canTransition('submitted', 'completed'), false);
  assert.deepEqual(allowedNextStatuses('closed'), []);
});

test('category must belong to the report type', () => {
  assert.ok(isValidCategory('complaint', 'weak_wifi'));
  assert.equal(isValidCategory('suggestion', 'weak_wifi'), false);
  assert.ok(isValidCategory('suggestion', 'coverage_improvement'));
});

test('AI validator keeps null location and rejects unknown categories', () => {
  const r = validateAiResult(
    { scopeStatus: 'in_scope', categoryCode: 'made_up', summary: ' ضعف   الإشارة ', location: null, impactLevel: 'extreme' },
    'complaint',
  );
  assert.equal(r.categoryCode, null);
  assert.equal(r.location, null);
  assert.equal(r.impactLevel, null);
  assert.equal(r.summary, 'ضعف الإشارة');
});

test('AI validator never lets the model change the report type categories', () => {
  const r = validateAiResult({ scopeStatus: 'in_scope', categoryCode: 'internet_outage', summary: 'x مقترح' }, 'suggestion');
  assert.equal(r.categoryCode, null);
});
