import { delegate, skip, startInterview } from '../grill/interviewEngine';
import { compileCompactPrompt } from './compactPrompt';
import { compile, FORMATS } from './index';
import { compileIssuePrompt } from './issuePrompt';
import { buildSpecModel, deriveTitle, normalizeGoal } from './specModel';
import { compileSpecPrompt } from './specPrompt';
import { compileXmlPrompt, escapeXml } from './xmlPrompt';

function session(raw: string, steps: ('d' | 's')[] = ['d', 's', 'd', 'd']) {
  let s = startInterview(raw);
  for (const step of steps) s = step === 'd' ? delegate(s) : skip(s);
  return { raw: s.raw, analysis: s.analysis, decisions: s.decisions };
}

const DUMP = 'So I want to add a CSV export for invoices in React. It must stream large files. What if there are zero invoices?';

describe('spec model', () => {
  it('normalizes spoken goals and titles', () => {
    expect(normalizeGoal('So I want to add a CSV export.')).toBe('Add a CSV export.');
    expect(normalizeGoal("okay, we'd like to fix login")).toBe('Fix login');
    expect(normalizeGoal('um so I want to uh add export')).toBe('Add export');
    expect(deriveTitle('I need to make the onboarding flow much better for brand new users on mobile', 'feature')).toBe(
      'Make the onboarding flow much better for brand new…',
    );
    expect(deriveTitle('', 'bugfix')).toBe('Fix');
  });

  it('merges dump facts with decisions and records skipped questions', () => {
    const m = buildSpecModel(session(DUMP));
    expect(m.goal).toBe('Add a CSV export for invoices in React.');
    expect(m.facts.stack).toEqual(['React']);
    expect(m.facts.constraints).toContain('It must stream large files.');
    expect(m.openQuestions).toHaveLength(1);
    expect(m.verification.at(-1)).toMatch(/full test suite/);
    expect(m.verification).toContain('Cover edge case: What if there are zero invoices?');
  });

  it('deduplicates repeated facts', () => {
    const input = session(DUMP, []);
    input.decisions.push({ questionId: 'x', facet: 'edgeCases', question: 'q', answer: 'what if there are zero invoices', source: 'typed', confidence: 1 });
    expect(buildSpecModel(input).facts.edgeCases).toHaveLength(1);
  });
});

describe('compilers', () => {
  const input = session(DUMP);

  it('spec prompt has every section in order', () => {
    const out = compileSpecPrompt(input);
    const headings = [...out.matchAll(/^## (.+)$/gm)].map((h) => h[1]);
    expect(headings).toEqual([
      'Context', 'Goal', 'Requirements', 'Technical Constraints', 'Edge Cases', 'Non-Goals', 'Acceptance Criteria', 'Open Questions', 'Verification Plan',
    ]);
    expect(out.startsWith('# Add a CSV export for invoices in React\n')).toBe(true);
  });

  it('spec prompt omits open questions when nothing was skipped and uses fallbacks', () => {
    const out = compileSpecPrompt(session('Dark mode toggle.', []));
    expect(out).not.toContain('## Open Questions');
    expect(out).toContain('- Follow existing project conventions.');
  });

  it('xml prompt uses the agent tags and escapes content', () => {
    const out = compileXmlPrompt(session('Fix <Header> & footer when x > 3.', []));
    for (const tag of ['<context>', '<task intent=', '<constraints>', '<verification>']) expect(out).toContain(tag);
    expect(out).toContain('Fix &lt;Header&gt; &amp; footer');
    expect(escapeXml('<a&b>')).toBe('&lt;a&amp;b&gt;');
  });

  it('xml prompt asks to resolve open questions first', () => {
    expect(compileXmlPrompt(input)).toMatch(/<open_questions>[\s\S]*Resolve <open_questions> first/);
  });

  it('compact prompt is short and bulleted', () => {
    const out = compileCompactPrompt(input);
    expect(out.split('\n')[0]).toBe('Add a CSV export for invoices in React.');
    expect(out).toContain('- Stack: React');
    expect(out).toContain('- Decide: ');
    expect(out).not.toContain('- Goal:');
    expect(out.length).toBeLessThan(compileSpecPrompt(input).length / 2);
  });

  it('issue prompt has labels, checklist and collapsed dictation', () => {
    const out = compileIssuePrompt(input);
    expect(out).toContain('**Labels:** `enhancement`');
    expect(out).toContain('<details><summary>Original dictation</summary>');
    expect(out).toMatch(/- \[ \] /);
  });

  it('architecture intent renders as an RFC', () => {
    const out = compileIssuePrompt(session('Design the architecture for an event-driven ingestion system with queues.', []));
    expect(out).toMatch(/^# RFC: /);
    expect(out).toContain('## Motivation');
    expect(out).toContain('## Proposal');
  });

  it('bug reports are labeled and framed as a problem', () => {
    const out = compileIssuePrompt(session('The login page crashes with a 500 error.', []));
    expect(out).toContain('`bug`');
    expect(out).toContain('## Problem');
  });

  it('registry exposes all four formats', () => {
    expect(FORMATS.map((f) => f.id)).toEqual(['spec', 'xml', 'compact', 'issue']);
    for (const f of FORMATS) expect(compile(f.id, input).length).toBeGreaterThan(50);
  });
});
