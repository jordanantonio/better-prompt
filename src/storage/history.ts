import type { Decision, Intent, OutputFormat } from '../types';

export interface HistoryEntry {
  id: string;
  createdAt: number;
  title: string;
  intent: Intent;
  raw: string;
  decisions: Decision[];
  format: OutputFormat;
  prompt: string;
  score: number;
}

export const HISTORY_KEY = 'better-prompt:history:v1';
export const HISTORY_LIMIT = 50;

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // access can throw in sandboxed iframes / privacy modes
  }
}

function isEntry(e: unknown): e is HistoryEntry {
  const x = e as HistoryEntry;
  return !!x && typeof x.id === 'string' && typeof x.prompt === 'string' && typeof x.createdAt === 'number';
}

export function loadHistory(): HistoryEntry[] {
  const raw = store()?.getItem(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

function save(entries: HistoryEntry[]): void {
  const s = store();
  if (!s) return;
  let list = entries.slice(0, HISTORY_LIMIT);
  // Quota errors: drop the oldest entries until it fits rather than losing everything.
  while (list.length) {
    try {
      s.setItem(HISTORY_KEY, JSON.stringify(list));
      return;
    } catch {
      list = list.slice(0, -1);
    }
  }
  s.removeItem(HISTORY_KEY);
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Add (or replace by id) an entry at the top; newest first, capped. */
export function addHistory(entry: Omit<HistoryEntry, 'id' | 'createdAt'> & Partial<Pick<HistoryEntry, 'id' | 'createdAt'>>): HistoryEntry {
  const full: HistoryEntry = { id: entry.id ?? newId(), createdAt: entry.createdAt ?? Date.now(), ...entry } as HistoryEntry;
  save([full, ...loadHistory().filter((e) => e.id !== full.id)]);
  return full;
}

export function removeHistory(id: string): void {
  save(loadHistory().filter((e) => e.id !== id));
}

export function clearHistory(): void {
  store()?.removeItem(HISTORY_KEY);
}
