import type { GrillMode } from '../grill/interviewEngine';
import type { Provider } from '../grill/llmClient';
import type { OutputFormat } from '../types';

export interface Settings {
  grillMode: GrillMode;
  provider: Provider;
  apiKeys: Partial<Record<Provider, string>>;
  model: string;
  /** Use Whisper (needs an OpenAI key) instead of the browser recognizer. */
  useWhisper: boolean;
  defaultFormat: OutputFormat;
  lang: string;
}

export const DEFAULT_SETTINGS: Settings = {
  grillMode: 'local',
  provider: 'anthropic',
  apiKeys: {},
  model: '',
  useWhisper: false,
  defaultFormat: 'spec',
  lang: 'en-US',
};

export const SETTINGS_KEY = 'better-prompt:settings:v1';

export function loadSettings(): Settings {
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed, apiKeys: { ...parsed.apiKeys } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // blocked storage: settings last for this session only
  }
}
