import { FACET_LABELS } from '../types';
import { buildSpecModel, type CompileInput } from './specModel';

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function list(tag: string, items: string[]): string {
  return items.length ? `  <${tag}>\n${items.map((i) => `    - ${escapeXml(i)}`).join('\n')}\n  </${tag}>` : '';
}

/** XML-tagged prompt in the shape Claude Code and Codex parse best. */
export function compileXmlPrompt(input: CompileInput): string {
  const m = buildSpecModel(input);
  const blocks = [
    `<context>\n${escapeXml(m.context)}\n</context>`,
    `<task intent="${m.intent}">\n  <goal>${escapeXml(m.goal)}</goal>\n${[
      list('users', m.facts.users),
      list('data_model', m.facts.dataModel),
      list('edge_cases', m.facts.edgeCases),
    ]
      .filter(Boolean)
      .join('\n')}\n</task>`,
    `<constraints>\n${[
      m.facts.stack.length ? `  <stack>${escapeXml(m.facts.stack.join(', '))}</stack>` : '',
      list('rules', m.facts.constraints),
      list('non_goals', m.facts.nonGoals),
    ]
      .filter(Boolean)
      .join('\n') || '  Follow existing project conventions.'}\n</constraints>`,
  ];
  if (m.openQuestions.length) {
    blocks.push(`<open_questions>\n${m.openQuestions.map((q) => `- ${escapeXml(q)}`).join('\n')}\n</open_questions>`);
  }
  blocks.push(`<verification>\n${m.verification.map((v, i) => `${i + 1}. ${escapeXml(v)}`).join('\n')}\n</verification>`);
  blocks.push(
    `Work through <task> within <constraints>. ${m.openQuestions.length ? 'Resolve <open_questions> first and state your decisions. ' : ''}Finish only when every step in <verification> passes.`,
  );
  return blocks.join('\n\n') + '\n';
}

export { FACET_LABELS };
