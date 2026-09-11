import { buildSpecModel, type CompileInput } from './specModel';

export function bullets(items: string[], fallback = 'None specified.'): string {
  return items.length ? items.map((i) => `- ${i}`).join('\n') : `- ${fallback}`;
}

/** Engineering Spec Prompt: full markdown spec with every section an agent needs. */
export function compileSpecPrompt(input: CompileInput): string {
  const m = buildSpecModel(input);
  const requirements = [...m.facts.users, ...m.facts.dataModel].filter((r) => r !== m.goal);
  const sections = [
    `# ${m.title}`,
    `## Context\n${m.context || 'No additional context.'}`,
    `## Goal\n${m.goal || 'Not stated.'}`,
    `## Requirements\n${bullets(requirements)}`,
    `## Technical Constraints\n${bullets([...(m.facts.stack.length ? [`Stack: ${m.facts.stack.join(', ')}`] : []), ...m.facts.constraints], 'Follow existing project conventions.')}`,
    `## Edge Cases\n${bullets(m.facts.edgeCases, 'Identify and handle empty, invalid and failure states.')}`,
    `## Non-Goals\n${bullets(m.facts.nonGoals, 'Anything not listed above.')}`,
    `## Acceptance Criteria\n${bullets(m.facts.acceptance, 'Behavior matches the goal and all tests pass.')}`,
  ];
  if (m.openQuestions.length) {
    sections.push(`## Open Questions\nDecide these explicitly and state your choice before coding:\n${bullets(m.openQuestions)}`);
  }
  sections.push(`## Verification Plan\n${m.verification.map((v, i) => `${i + 1}. ${v}`).join('\n')}`);
  return sections.join('\n\n') + '\n';
}
