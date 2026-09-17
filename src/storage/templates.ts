import type { Intent } from '../types';

export interface PromptTemplate {
  id: string;
  name: string;
  intent: Intent;
  /** Starter brain-dump the user edits or dictates over. */
  starter: string;
  builtIn?: boolean;
}

export const BUILT_IN_TEMPLATES: PromptTemplate[] = [
  {
    id: 'builtin.feature',
    name: 'New feature',
    intent: 'feature',
    builtIn: true,
    starter: 'I want to add [feature] so that [user] can [outcome]. It lives in [area of the app]. ',
  },
  {
    id: 'builtin.bug',
    name: 'Bug report',
    intent: 'bugfix',
    builtIn: true,
    starter: 'When I [steps], I expect [expected] but instead [actual]. The error is [message]. ',
  },
  {
    id: 'builtin.refactor',
    name: 'Refactor',
    intent: 'refactor',
    builtIn: true,
    starter: 'Refactor [module] because [pain]. Behavior must not change. ',
  },
  {
    id: 'builtin.architecture',
    name: 'Architecture / RFC',
    intent: 'architecture',
    builtIn: true,
    starter: 'Design the architecture for [system] that must handle [load]. Today it [current state]. ',
  },
  {
    id: 'builtin.ui',
    name: 'UI component',
    intent: 'ui-component',
    builtIn: true,
    starter: 'Build a [component] component that [job]. It is used in [screens]. ',
  },
];

export const TEMPLATES_KEY = 'better-prompt:templates:v1';

export function loadCustomTemplates(): PromptTemplate[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((t): t is PromptTemplate => !!t && typeof t.id === 'string' && typeof t.starter === 'string')
      : [];
  } catch {
    return [];
  }
}

export function allTemplates(): PromptTemplate[] {
  return [...BUILT_IN_TEMPLATES, ...loadCustomTemplates()];
}

export function saveCustomTemplate(t: Omit<PromptTemplate, 'id' | 'builtIn'>): PromptTemplate {
  const tpl: PromptTemplate = { ...t, id: `custom.${Date.now().toString(36)}` };
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify([...loadCustomTemplates(), tpl]));
  } catch {
    // storage full or blocked: template still usable this session
  }
  return tpl;
}

export function deleteCustomTemplate(id: string): void {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(loadCustomTemplates().filter((t) => t.id !== id)));
  } catch {
    // ignore
  }
}
