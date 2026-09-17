// @vitest-environment jsdom
import { addHistory, clearHistory, HISTORY_KEY, HISTORY_LIMIT, loadHistory, removeHistory } from './history';

const base = {
  title: 'Export',
  intent: 'feature' as const,
  raw: 'add export',
  decisions: [],
  format: 'spec' as const,
  prompt: '# Export',
  score: 70,
};

beforeEach(() => localStorage.clear());

describe('history', () => {
  it('starts empty and persists newest first', () => {
    expect(loadHistory()).toEqual([]);
    const a = addHistory({ ...base, title: 'A' });
    const b = addHistory({ ...base, title: 'B' });
    expect(loadHistory().map((e) => e.id)).toEqual([b.id, a.id]);
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)).toHaveLength(2);
  });

  it('assigns ids and timestamps, even when passed undefined', () => {
    const e = addHistory({ ...base, id: undefined });
    expect(e.id).toBeTruthy();
    expect(e.createdAt).toBeGreaterThan(0);
  });

  it('replaces an entry with the same id', () => {
    const e = addHistory(base);
    addHistory({ ...e, prompt: 'updated' });
    expect(loadHistory()).toHaveLength(1);
    expect(loadHistory()[0].prompt).toBe('updated');
  });

  it('caps the list', () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) addHistory({ ...base, title: String(i) });
    const list = loadHistory();
    expect(list).toHaveLength(HISTORY_LIMIT);
    expect(list[0].title).toBe(String(HISTORY_LIMIT + 4));
  });

  it('removes and clears', () => {
    const e = addHistory(base);
    addHistory(base);
    removeHistory(e.id);
    expect(loadHistory().find((x) => x.id === e.id)).toBeUndefined();
    clearHistory();
    expect(loadHistory()).toEqual([]);
  });

  it('survives corrupt or foreign data', () => {
    localStorage.setItem(HISTORY_KEY, '{not json');
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ nope: 1 }, { ...base, id: 'x', createdAt: 1 }]));
    expect(loadHistory().map((e) => e.id)).toEqual(['x']);
  });

  it('drops oldest entries when storage quota is exceeded', () => {
    addHistory({ ...base, title: 'old' });
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (JSON.parse(v).length > 1) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
    addHistory({ ...base, title: 'new' });
    spy.mockRestore();
    expect(loadHistory().map((e) => e.title)).toEqual(['new']);
  });
});
