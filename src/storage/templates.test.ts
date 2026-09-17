// @vitest-environment jsdom
import { allTemplates, BUILT_IN_TEMPLATES, deleteCustomTemplate, saveCustomTemplate, TEMPLATES_KEY } from './templates';

beforeEach(() => localStorage.clear());

describe('templates', () => {
  it('ships one built-in per intent', () => {
    expect(new Set(BUILT_IN_TEMPLATES.map((t) => t.intent)).size).toBe(5);
    expect(allTemplates()).toHaveLength(5);
  });

  it('saves and deletes custom templates', () => {
    const t = saveCustomTemplate({ name: 'Mine', intent: 'feature', starter: 'Add X' });
    expect(allTemplates().at(-1)).toEqual(t);
    deleteCustomTemplate(t.id);
    expect(allTemplates()).toHaveLength(5);
  });

  it('ignores corrupt storage', () => {
    localStorage.setItem(TEMPLATES_KEY, 'garbage');
    expect(allTemplates()).toHaveLength(5);
  });
});
