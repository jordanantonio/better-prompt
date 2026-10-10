import type { HistoryEntry } from '../storage/history';
import type { PromptTemplate } from '../storage/templates';

interface Props {
  history: HistoryEntry[];
  templates: PromptTemplate[];
  onOpen: (e: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onUseTemplate: (t: PromptTemplate) => void;
  onDeleteTemplate: (id: string) => void;
}

const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function HistoryPanel({ history, templates, onOpen, onDelete, onUseTemplate, onDeleteTemplate }: Props) {
  return (
    <aside className="space-y-4">
      <section aria-labelledby="tpl-heading" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h2 id="tpl-heading" className="text-sm font-medium text-zinc-300">
          Templates
        </h2>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {templates.map((t) => (
            <li key={t.id} className="flex items-center">
              <button
                type="button"
                onClick={() => onUseTemplate(t)}
                className="rounded-full border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-orange-400"
              >
                {t.name}
              </button>
              {!t.builtIn && (
                <button type="button" aria-label={`Delete template ${t.name}`} onClick={() => onDeleteTemplate(t.id)} className="px-1 text-xs text-zinc-600 hover:text-red-400">
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="history-heading" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h2 id="history-heading" className="text-sm font-medium text-zinc-300">
          History
        </h2>
        {history.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-500">Compiled prompts are saved here, in this browser only.</p>
        ) : (
          <ul className="mt-2 max-h-80 space-y-1 overflow-auto">
            {history.map((e) => (
              <li key={e.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-zinc-800/60">
                <button type="button" onClick={() => onOpen(e)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm text-zinc-200">{e.title}</span>
                  <span className="text-xs text-zinc-500">
                    {fmt.format(e.createdAt)} · {e.format} · {e.score}/100
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${e.title}`}
                  onClick={() => onDelete(e.id)}
                  className="text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-red-400 focus:opacity-100"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
