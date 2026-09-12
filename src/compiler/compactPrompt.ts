import { buildSpecModel, type CompileInput } from './specModel';

const clip = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Compact Action Prompt: a tight bulleted prompt for quick tasks. */
export function compileCompactPrompt(input: CompileInput): string {
  const m = buildSpecModel(input);
  const lines = [`${m.title}.`];
  const add = (label: string, items: string[], max = 3) => {
    if (items.length) lines.push(`- ${label}: ${items.slice(0, max).map((i) => clip(i.replace(/[.]+$/, ''))).join('; ')}`);
  };
  if (m.goal && m.goal.replace(/[.!?]+$/, '') !== m.title) add('Goal', [m.goal], 1);
  if (m.facts.stack.length) lines.push(`- Stack: ${m.facts.stack.join(', ')}`);
  add('Must', [...m.facts.users, ...m.facts.dataModel, ...m.facts.constraints], 4);
  add('Handle', m.facts.edgeCases);
  add('Skip', m.facts.nonGoals);
  add('Decide', m.openQuestions);
  add('Done when', m.facts.acceptance.length ? m.facts.acceptance : [m.verification.at(-1) ?? 'tests pass'], 2);
  return lines.join('\n') + '\n';
}
