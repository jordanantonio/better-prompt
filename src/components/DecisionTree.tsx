import { coveredFacets, type InterviewState } from '../grill/interviewEngine';
import { FACET_KEYS, FACET_LABELS } from '../types';
import { FACET_WEIGHTS } from '../grill/ambiguityDetector';

/** Sidebar: which branches are resolved, open, or being asked right now. */
export function DecisionTree({ state }: { state: InterviewState }) {
  const covered = coveredFacets(state);
  const weights = FACET_WEIGHTS[state.analysis.intent];
  return (
    <aside aria-label="Decision tree" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <h2 className="text-sm font-medium text-zinc-300">Decision tree</h2>
      <p className="mt-0.5 text-xs text-zinc-500">Intent: {state.analysis.intent}</p>
      <ul className="mt-3 space-y-3">
        {FACET_KEYS.filter((k) => weights[k] > 0).map((k) => {
          const decisions = state.decisions.filter((d) => d.facet === k);
          const asking = state.current?.facet === k;
          const fromDump = state.analysis.facets[k].length > 0;
          const status = asking ? 'asking' : covered.has(k) ? 'resolved' : 'open';
          return (
            <li key={k}>
              <div className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden="true"
                  className={`size-2.5 rounded-full ${status === 'resolved' ? 'bg-emerald-400' : status === 'asking' ? 'animate-pulse bg-orange-400' : 'border border-zinc-600'}`}
                />
                <span className={status === 'open' ? 'text-zinc-500' : 'text-zinc-200'}>{FACET_LABELS[k]}</span>
                <span className="sr-only">({status})</span>
                {fromDump && <span className="ml-auto text-[10px] tracking-wide text-zinc-600 uppercase">from dump</span>}
              </div>
              {decisions.length > 0 && (
                <ul className="mt-1 ml-4.5 space-y-0.5 border-l border-zinc-800 pl-3">
                  {decisions.map((d) => (
                    <li key={d.questionId} className="text-xs text-zinc-400">
                      {d.source === 'skipped' ? (
                        <span className="text-zinc-600 italic">skipped: {d.question}</span>
                      ) : (
                        <>
                          {d.answer}
                          {d.source === 'delegated' && <span className="text-zinc-600"> (recommended)</span>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
