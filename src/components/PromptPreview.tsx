import { useState } from 'react';
import { FORMATS } from '../compiler';
import type { QualityDelta } from '../compiler/qualityScorer';
import { copyText, downloadText, slugify } from '../lib/download';
import { highlight, type TokenType } from '../lib/highlight';
import type { OutputFormat } from '../types';
import { QualityBadge } from './QualityBadge';

const TOKEN_CLASS: Record<TokenType, string> = {
  heading: 'font-semibold text-orange-300',
  tag: 'text-sky-400',
  bullet: 'text-orange-400',
  number: 'text-orange-400',
  checkbox: 'text-emerald-400',
  code: 'rounded bg-zinc-800 px-1 text-amber-200',
  bold: 'font-semibold text-zinc-50',
  text: '',
};

interface Props {
  title: string;
  prompt: string;
  format: OutputFormat;
  onFormatChange: (f: OutputFormat) => void;
  quality: QualityDelta;
}

/** Compiled prompt with format tabs, highlighting, copy and download. */
export function PromptPreview({ title, prompt, format, onFormatChange, quality }: Props) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    setCopied(await copyText(prompt));
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <section aria-labelledby="preview-heading" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="preview-heading" className="text-sm font-medium text-zinc-300">
          Compiled prompt
        </h2>
        <div role="tablist" aria-label="Output format" className="flex flex-wrap gap-1 rounded-xl bg-zinc-950 p-1">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              role="tab"
              type="button"
              aria-selected={f.id === format}
              onClick={() => onFormatChange(f.id)}
              className={`rounded-lg px-2.5 py-1 text-xs ${f.id === format ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <QualityBadge quality={quality} />
      </div>

      <pre className="mt-3 max-h-[28rem] overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-[13px] leading-relaxed whitespace-pre-wrap text-zinc-300">
        <code>
          {highlight(prompt).map((t, i) =>
            t.type === 'text' ? t.text : (
              <span key={i} className={TOKEN_CLASS[t.type]}>
                {t.text}
              </span>
            ),
          )}
        </code>
      </pre>

      <div className="mt-3 flex gap-2">
        <button type="button" onClick={copy} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-400">
          {copied ? 'Copied ✓' : 'Copy prompt'}
        </button>
        <button
          type="button"
          onClick={() => downloadText(`${slugify(title)}-${format}.md`, prompt)}
          className="rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          Download .md
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? 'Prompt copied to clipboard' : ''}
        </span>
      </div>
    </section>
  );
}
