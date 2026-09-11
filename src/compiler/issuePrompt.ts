import { bullets } from './specPrompt';
import { buildSpecModel, type CompileInput } from './specModel';

const LABELS: Record<string, string> = {
  feature: 'enhancement',
  bugfix: 'bug',
  refactor: 'refactor',
  architecture: 'rfc',
  'ui-component': 'ui',
};

/** GitHub Issue / RFC markdown with task checklists. */
export function compileIssuePrompt(input: CompileInput): string {
  const m = buildSpecModel(input);
  const isRfc = m.intent === 'architecture';
  const checklist = (items: string[]) => items.map((i) => `- [ ] ${i}`).join('\n');
  const out = [
    `# ${isRfc ? 'RFC: ' : ''}${m.title}`,
    `**Labels:** \`${LABELS[m.intent]}\``,
    `## ${isRfc ? 'Motivation' : m.intent === 'bugfix' ? 'Problem' : 'Summary'}\n${m.goal || m.context}`,
    `<details><summary>Original dictation</summary>\n\n${m.context}\n\n</details>`,
  ];
  if (isRfc) out.push(`## Proposal\n${bullets([...m.facts.dataModel, ...m.facts.stack.map((s) => `Uses ${s}`)])}`);
  else out.push(`## Details\n${bullets([...m.facts.users, ...m.facts.dataModel])}`);
  out.push(`## Constraints\n${bullets(m.facts.constraints)}`);
  out.push(`## Edge Cases\n${bullets(m.facts.edgeCases)}`);
  out.push(`## Out of Scope\n${bullets(m.facts.nonGoals)}`);
  if (m.openQuestions.length) out.push(`## ${isRfc ? 'Unresolved Questions' : 'Open Questions'}\n${bullets(m.openQuestions)}`);
  out.push(`## Acceptance Criteria\n${checklist(m.verification)}`);
  return out.join('\n\n') + '\n';
}
