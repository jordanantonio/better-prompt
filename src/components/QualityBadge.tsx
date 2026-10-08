import type { QualityDelta } from '../compiler/qualityScorer';

const AXES = [
  ['specificity', 'Specificity'],
  ['testability', 'Testability'],
  ['scopeClarity', 'Scope clarity'],
  ['edgeCaseCoverage', 'Edge cases'],
] as const;

/** Before/after quality meter: raw brain-dump vs compiled prompt. */
export function QualityBadge({ quality }: { quality: QualityDelta }) {
  const { before, after, delta } = quality;
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-zinc-400">Prompt quality</span>
        <span className={`text-sm font-semibold tabular-nums ${delta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {before.overall} → {after.overall} ({delta >= 0 ? '+' : ''}
          {delta})
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {AXES.map(([key, label]) => (
          <div key={key}>
            <dt className="flex justify-between text-zinc-500">
              {label}
              <span className="tabular-nums text-zinc-300">
                {before[key]} → {after[key]}
              </span>
            </dt>
            <dd className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-emerald-500/80" style={{ width: `${after[key]}%` }} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-zinc-500">
        ~{after.tokens} tokens (dump was ~{before.tokens})
      </p>
    </div>
  );
}
