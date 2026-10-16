import { cleanTranscript } from '../voice/transcriptCleaner';
import { analyze } from '../grill/ambiguityDetector';
import { FACET_LABELS, type Intent } from '../types';

const INTENTS: { id: Intent; label: string }[] = [
  { id: 'feature', label: 'Feature' },
  { id: 'bugfix', label: 'Bug fix' },
  { id: 'refactor', label: 'Refactor' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'ui-component', label: 'UI component' },
];

interface Props {
  value: string;
  onChange: (v: string) => void;
  intent: Intent | 'auto';
  onIntentChange: (i: Intent | 'auto') => void;
  onStart: () => void;
  onSaveTemplate: (name: string) => void;
}

/** Editable brain-dump with a live completeness read-out before the grilling starts. */
export function TranscriptEditor({ value, onChange, intent, onIntentChange, onStart, onSaveTemplate }: Props) {
  const analysis = value.trim() ? analyze(value, intent === 'auto' ? undefined : intent) : null;
  return (
    <section aria-labelledby="dump-heading" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="dump-heading" className="text-sm font-medium text-zinc-300">
          Brain-dump
        </h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="intent" className="text-zinc-500">
            Intent
          </label>
          <select
            id="intent"
            value={intent}
            onChange={(e) => onIntentChange(e.target.value as Intent | 'auto')}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
          >
            <option value="auto">Auto{analysis && intent === 'auto' ? ` (${analysis.intent})` : ''}</option>
            {INTENTS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Speak or type what you want built. Ramble freely — the grill comes next."
        rows={7}
        className="mt-3 w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!value.trim()}
          onClick={onStart}
          className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Grill me
        </button>
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => onChange(cleanTranscript(value))}
          className="rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
        >
          Clean up fillers
        </button>
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => {
            const name = window.prompt('Template name');
            if (name?.trim()) onSaveTemplate(name.trim());
          }}
          className="rounded-xl px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200 disabled:opacity-40"
        >
          Save as template
        </button>
        {analysis && (
          <p className="text-sm text-zinc-400">
            <span className="font-medium text-zinc-200">{analysis.completeness}%</span> complete
            {analysis.ambiguities.length > 0 && (
              <> · missing {analysis.ambiguities.filter((a) => !a.reason.startsWith('Vague')).map((a) => FACET_LABELS[a.facet]).slice(0, 3).join(', ')}</>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
