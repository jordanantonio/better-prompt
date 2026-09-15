import { delegate, startInterview } from '../grill/interviewEngine';
import { compile } from './index';
import { compareQuality, estimateTokens, scorePrompt } from './qualityScorer';

const RAW = 'um so I want like a nice fast export thing for invoices, maybe CSV, some stuff like that';

describe('estimateTokens', () => {
  it('is zero for blank text and grows with length', () => {
    expect(estimateTokens('  ')).toBe(0);
    expect(estimateTokens('hello')).toBeGreaterThan(0);
    expect(estimateTokens('word '.repeat(100))).toBeGreaterThan(estimateTokens('word '.repeat(10)));
  });

  it('is in the right ballpark (~4 chars/token)', () => {
    const text = 'The quick brown fox jumps over the lazy dog. '.repeat(20);
    const t = estimateTokens(text);
    expect(t).toBeGreaterThan(180);
    expect(t).toBeLessThan(320);
  });
});

describe('scorePrompt', () => {
  it('scores empty text as zero', () => {
    expect(scorePrompt('')).toMatchObject({ overall: 0, tokens: 0 });
  });

  it('keeps every axis within 0–100', () => {
    const s = scorePrompt('test '.repeat(500));
    for (const v of [s.specificity, s.testability, s.scopeClarity, s.edgeCaseCoverage, s.overall]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it('penalizes vague wording', () => {
    expect(scorePrompt('Make it fast and nice and simple, maybe better').specificity).toBeLessThan(
      scorePrompt('Export must finish in under 200ms for 10000 rows in exportInvoices.ts').specificity,
    );
  });

  it('rewards explicit verification, scope and edge cases', () => {
    const s = scorePrompt('## Non-Goals\n- No PDF\n## Edge Cases\n- Empty list\n- Network error\n## Verification\n- Unit tests pass');
    expect(s.testability).toBeGreaterThan(40);
    expect(s.scopeClarity).toBeGreaterThan(40);
    expect(s.edgeCaseCoverage).toBeGreaterThan(40);
  });
});

describe('compareQuality', () => {
  it('a compiled spec beats the raw brain-dump on every axis', () => {
    let s = startInterview(RAW);
    while (s.status === 'asking') s = delegate(s);
    const compiled = compile('spec', { raw: s.raw, analysis: s.analysis, decisions: s.decisions });
    const q = compareQuality(RAW, compiled);
    expect(q.delta).toBeGreaterThan(30);
    expect(q.after.testability).toBeGreaterThan(q.before.testability);
    expect(q.after.scopeClarity).toBeGreaterThan(q.before.scopeClarity);
    expect(q.after.edgeCaseCoverage).toBeGreaterThan(q.before.edgeCaseCoverage);
    expect(q.after.tokens).toBeGreaterThan(q.before.tokens);
  });
});
