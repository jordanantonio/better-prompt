import { useEffect, useState } from 'react';
import { isEditableTarget } from '../hooks/useHotkeys';
import { progress, readinessScore, type InterviewState } from '../grill/interviewEngine';
import { FACET_LABELS } from '../types';

interface Props {
  state: InterviewState;
  loading: boolean;
  error: string | null;
  onChoose: (index: number) => void;
  onAnswer: (text: string) => void;
  onSkip: () => void;
  onDelegate: () => void;
  onUndo: () => void;
  onFinish: () => void;
  onRetry: () => void;
  /** true while the mic is capturing a spoken answer */
  listening: boolean;
  onVoiceAnswer: () => void;
}

/** One focused grill question at a time, with recommended options. */
export function InterviewPanel({ state, loading, error, onChoose, onAnswer, onSkip, onDelegate, onUndo, onFinish, onRetry, listening, onVoiceAnswer }: Props) {
  const [draft, setDraft] = useState('');
  const q = state.current;
  const { asked, total } = progress(state);
  const readiness = readinessScore(state);

  // 1–5 pick an option, unless the user is typing an answer.
  useEffect(() => {
    if (!q || loading) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= q.options.length) {
        e.preventDefault();
        onChoose(n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, loading, onChoose]);

  const submit = () => {
    if (!draft.trim()) return;
    onAnswer(draft);
    setDraft('');
  };

  return (
    <section aria-labelledby="grill-heading" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id="grill-heading" className="text-sm font-medium text-zinc-300">
          Grill-me interview
          <span className="ml-2 text-zinc-500">
            {asked}
            {state.mode === 'local' ? ` / ${total}` : ''} answered
          </span>
        </h2>
        <div className="flex items-center gap-2 text-sm" title="How ready the spec is to compile">
          <span className="text-zinc-500">Readiness</span>
          <div className="h-2 w-28 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={readiness} aria-valuemin={0} aria-valuemax={100} aria-label="Readiness">
            <div className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-400 transition-all" style={{ width: `${readiness}%` }} />
          </div>
          <span className="w-9 text-right font-medium tabular-nums text-zinc-200">{readiness}%</span>
        </div>
      </div>

      {loading && <p className="mt-6 animate-pulse text-zinc-400">Thinking of the sharpest next question…</p>}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {!q && !loading && error && (
        <div className="mt-3 flex gap-2 text-sm">
          <button type="button" onClick={onRetry} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800">
            Retry
          </button>
          <button type="button" onClick={onFinish} className="rounded-lg bg-orange-500 px-3 py-1.5 font-medium text-white hover:bg-orange-400">
            Finish with what we have
          </button>
        </div>
      )}

      {q && !loading && (
        <div className="mt-5">
          <p className="text-xs font-medium tracking-wide text-orange-400 uppercase">{FACET_LABELS[q.facet]}</p>
          <p className="mt-1 text-xl leading-snug font-semibold text-zinc-50">{q.text}</p>
          {q.why && <p className="mt-1 text-sm text-zinc-500">{q.why}</p>}

          {q.options.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {q.options.map((opt, i) => (
                <li key={opt}>
                  <button
                    type="button"
                    onClick={() => onChoose(i)}
                    className={`rounded-full border px-3.5 py-1.5 text-left text-sm transition hover:border-orange-400 hover:text-white ${
                      i === q.recommended ? 'border-orange-500/70 bg-orange-500/10 text-orange-100' : 'border-zinc-700 text-zinc-300'
                    }`}
                  >
                    <span className="mr-1.5 text-zinc-500">{i + 1}</span>
                    {opt}
                    {i === q.recommended && <span className="ml-2 text-xs text-orange-400">recommended</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Or type your own answer…"
              aria-label="Your answer"
              className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={onVoiceAnswer}
              aria-pressed={listening}
              className={`rounded-xl px-3 py-2 text-sm font-medium ${listening ? 'bg-orange-500 text-white' : 'border border-zinc-700 text-zinc-300 hover:bg-zinc-800'}`}
            >
              {listening ? 'Listening… tap to stop' : '🎙 Answer by voice'}
            </button>
            <button type="submit" disabled={!draft.trim()} className="rounded-xl bg-zinc-100 px-3 py-2 text-sm font-medium text-zinc-900 disabled:opacity-40">
              Answer
            </button>
          </form>

          <p className="mt-2 text-xs text-zinc-500">
            Voice commands: “option two”, “you decide”, “skip”, “scratch that”, “finish spec”.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={onDelegate} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800">
              You decide
            </button>
            <button type="button" onClick={onSkip} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800">
              Skip
            </button>
            <button type="button" onClick={onUndo} disabled={!state.decisions.length} className="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-200 disabled:opacity-30">
              Undo
            </button>
            <button type="button" onClick={onFinish} className="ml-auto rounded-lg bg-orange-500 px-3 py-1.5 font-medium text-white hover:bg-orange-400">
              Finish spec
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
