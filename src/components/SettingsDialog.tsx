import { useEffect, useRef, useState } from 'react';
import { DEFAULT_MODELS, type Provider } from '../grill/llmClient';
import type { Settings } from '../storage/settings';

const PROVIDERS: { id: Provider; label: string; keyHint: string }[] = [
  { id: 'anthropic', label: 'Anthropic', keyHint: 'sk-ant-…' },
  { id: 'openai', label: 'OpenAI', keyHint: 'sk-…' },
  { id: 'openrouter', label: 'OpenRouter', keyHint: 'sk-or-…' },
];

interface Props {
  open: boolean;
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
}

/** BYOK settings. Keys stay in this browser's localStorage and are sent only to the chosen provider. */
export function SettingsDialog({ open, settings, onSave, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setDraft(settings);
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open, settings]);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setDraft((s) => ({ ...s, [k]: v }));
  const provider = PROVIDERS.find((p) => p.id === draft.provider)!;
  const input = 'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none';

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 backdrop:bg-black/60"
    >
      <form
        method="dialog"
        className="space-y-5 p-6"
        onSubmit={() => {
          onSave(draft);
        }}
      >
        <h2 id="settings-title" className="text-lg font-semibold">
          Settings
        </h2>

        <fieldset>
          <legend className="text-sm font-medium text-zinc-300">Grill mode</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            {(['local', 'llm'] as const).map((m) => (
              <label key={m} className={`cursor-pointer rounded-xl border p-3 ${draft.grillMode === m ? 'border-orange-500 bg-orange-500/10' : 'border-zinc-700'}`}>
                <input type="radio" name="mode" className="sr-only" checked={draft.grillMode === m} onChange={() => set('grillMode', m)} />
                <span className="block font-medium">{m === 'local' ? 'Smart local' : 'LLM-powered'}</span>
                <span className="text-xs text-zinc-400">{m === 'local' ? 'No key needed, deterministic question trees.' : 'Adaptive questions from your own API key.'}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="text-zinc-300">Provider</span>
            <select value={draft.provider} onChange={(e) => set('provider', e.target.value as Provider)} className={`mt-1 ${input}`}>
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-zinc-300">Model</span>
            <input value={draft.model} onChange={(e) => set('model', e.target.value)} placeholder={DEFAULT_MODELS[draft.provider]} className={`mt-1 ${input}`} />
          </label>
        </div>

        <label className="block text-sm">
          <span className="text-zinc-300">{provider.label} API key</span>
          <input
            type="password"
            autoComplete="off"
            value={draft.apiKeys[draft.provider] ?? ''}
            onChange={(e) => set('apiKeys', { ...draft.apiKeys, [draft.provider]: e.target.value })}
            placeholder={provider.keyHint}
            className={`mt-1 font-mono ${input}`}
          />
        </label>

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={draft.useWhisper} onChange={(e) => set('useWhisper', e.target.checked)} className="mt-1 accent-orange-500" />
          <span>
            <span className="text-zinc-200">Use Whisper for dictation</span>
            <span className="block text-xs text-zinc-500">Higher accuracy for technical terms. Uses your OpenAI key{draft.apiKeys.openai ? '' : ' (add one under the OpenAI provider)'}.</span>
          </span>
        </label>

        <p className="rounded-lg bg-zinc-950 p-3 text-xs text-zinc-500">
          Keys are stored only in this browser (localStorage) and sent directly to the provider you choose. Use a key with a spending limit.
        </p>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200">
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-400">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
