import type { OutputFormat } from '../types';
import { compileCompactPrompt } from './compactPrompt';
import { compileIssuePrompt } from './issuePrompt';
import type { CompileInput } from './specModel';
import { compileSpecPrompt } from './specPrompt';
import { compileXmlPrompt } from './xmlPrompt';

export type { CompileInput } from './specModel';

export const FORMATS: { id: OutputFormat; label: string; ext: string }[] = [
  { id: 'spec', label: 'Engineering Spec', ext: 'md' },
  { id: 'xml', label: 'Claude Code / Codex XML', ext: 'md' },
  { id: 'compact', label: 'Compact Action', ext: 'md' },
  { id: 'issue', label: 'GitHub Issue / RFC', ext: 'md' },
];

const COMPILERS: Record<OutputFormat, (input: CompileInput) => string> = {
  spec: compileSpecPrompt,
  xml: compileXmlPrompt,
  compact: compileCompactPrompt,
  issue: compileIssuePrompt,
};

export function compile(format: OutputFormat, input: CompileInput): string {
  return COMPILERS[format](input);
}
