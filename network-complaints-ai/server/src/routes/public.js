import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { COMPLAINT_CATEGORIES, SUGGESTION_CATEGORIES } from '../domain/categories.js';
import { isAiConfigured } from '../ai/groqClient.js';
import { analyzeSchema, parse, submitSchema } from '../services/validation.js';
import { createAnalyzedDraft } from '../services/drafts.js';
import { submitReport } from '../services/reports.js';

const limitMessage = { error: { code: 'rate_limited', message: 'طلبات كثيرة خلال وقت قصير. انتظر دقيقة ثم حاول مجددًا.' } };
const analyzeLimiter = rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: true, legacyHeaders: false, message: limitMessage });
const submitLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 15, standardHeaders: true, legacyHeaders: false, message: limitMessage });

export const publicRouter = Router();

publicRouter.get('/config', (_req, res) => {
  res.json({
    aiEnabled: isAiConfigured(),
    categories: {
      complaint: COMPLAINT_CATEGORIES.map(({ code, nameAr }) => ({ code, name: nameAr })),
      suggestion: SUGGESTION_CATEGORIES.map(({ code, nameAr }) => ({ code, name: nameAr })),
    },
  });
});

// Step 1: AI preview — only reportType + description are accepted and sent to the AI
publicRouter.post('/report-drafts/analyze', analyzeLimiter, async (req, res, next) => {
  try {
    const input = parse(analyzeSchema, req.body);
    res.json(await createAnalyzedDraft(input));
  } catch (err) {
    next(err);
  }
});

// Step 2: confirmed submission (with an AI draft, or manual fill when AI is unavailable)
publicRouter.post('/reports', submitLimiter, async (req, res, next) => {
  try {
    const input = parse(submitSchema, req.body);
    const result = await submitReport(input);
    res.status(result.duplicate ? 200 : 201).json({ referenceNumber: result.referenceNumber, createdAt: result.createdAt });
  } catch (err) {
    next(err);
  }
});
