import type { Dictation } from '../hooks/useDictation';
import { Waveform } from './Waveform';

const LABEL: Record<Dictation['state'], string> = {
  idle: 'Hold Space or press ⌘⇧M to dictate',
  listening: 'Listening… release Space or press ⌘⇧M to stop',
  paused: 'Paused',
  unsupported: 'Live dictation unavailable in this browser',
  error: 'Microphone error',
  transcribing: 'Transcribing with Whisper…',
};

export function MicBar({ dictation }: { dictation: Dictation }) {
  const { state, interim, error, meter, toggle, pause, resume } = dictation;
  const listening = state === 'listening';
  return (
    <section aria-label="Microphone" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={listening}
          aria-label={listening ? 'Stop dictation' : 'Start dictation'}
          className={`grid size-14 shrink-0 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 ${
            listening ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="9" y="3" width="6" height="11" rx="3" fill={listening ? 'currentColor' : 'none'} />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <Waveform meter={meter} active={listening} />
          <p className="mt-1 truncate text-sm text-zinc-400" aria-live="polite">
            {interim ? <span className="text-zinc-200 italic">{interim}</span> : LABEL[state]}
          </p>
        </div>
        {(listening || state === 'paused') && (
          <button
            type="button"
            onClick={listening ? pause : resume}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            {listening ? 'Pause' : 'Resume'}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}
