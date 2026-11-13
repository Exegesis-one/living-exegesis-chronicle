// Batch runner for src/lib/caf/world-survey.ts. Run: SURVEY_TIER=fast|slow SURVEY_SEEDS=777,11 bunx vitest run --dir scripts/survey
import { it } from 'vitest';
import { appendFileSync, mkdirSync } from 'fs';
import { FAST_SEEDS, surveyConditions } from '../../src/lib/caf/world-survey';
it('survey', () => {
  const tier = (process.env.SURVEY_TIER ?? 'fast') as 'fast' | 'slow';
  const seeds = process.env.SURVEY_SEEDS ? process.env.SURVEY_SEEDS.split(',').map(Number) : FAST_SEEDS;
  const out = process.env.SURVEY_OUT ?? '/tmp/survey/reports.jsonl'; mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true });
  for (const s of seeds) appendFileSync(out, JSON.stringify(surveyConditions(s, tier)) + '\n');
}, 600000);
