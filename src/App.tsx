import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DecisionTree } from './components/DecisionTree';
import { HistoryPanel } from './components/HistoryPanel';
import { InterviewPanel } from './components/InterviewPanel';
import { MicBar } from './components/MicBar';
import { PromptPreview } from './components/PromptPreview';
import { SettingsDialog } from './components/SettingsDialog';
import { TranscriptEditor } from './components/TranscriptEditor';
import { compile } from './compiler';
import { compareQuality } from './compiler/qualityScorer';
import { buildSpecModel } from './compiler/specModel';
import {
  answer,
  applyVoiceAnswer,
  chooseOption,
  delegate,
  finish,
  skip,
  startInterview,
  undo,
  type InterviewState,
} from './grill/interviewEngine';
import { detectIntent } from './grill/ambiguityDetector';
import { nextLlmQuestion } from './grill/llmGrill';
import { useDictation } from './hooks/useDictation';
import { useHotkeys } from './hooks/useHotkeys';
import { addHistory, loadHistory, removeHistory, type HistoryEntry } from './storage/history';
import { loadSettings, saveSettings, type Settings } from './storage/settings';
import { allTemplates, deleteCustomTemplate, saveCustomTemplate, type PromptTemplate } from './storage/templates';
import type { Intent, OutputFormat } from './types';
import { cleanTranscript } from './voice/transcriptCleaner';
import { parseVoiceCommand } from './voice/voiceCommands';

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dump, setDump] = useState('');
  const [intent, setIntent] = useState<Intent | 'auto'>('auto');
  const [interview, setInterview] = useState<InterviewState | null>(null);
  const [format, setFormat] = useState<OutputFormat>(settings.defaultFormat);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [templates, setTemplates] = useState<PromptTemplate[]>(allTemplates);
  const historyId = useRef<string | null>(null);
  const [llmLoading, setLlmLoading] = useState(false);
  const [llmError, setLlmError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const startGrill = useCallback(
    (raw: string) => {
      if (!raw.trim()) return;
      historyId.current = null;
      setInterview(startInterview(raw.trim(), { intent: intent === 'auto' ? undefined : intent, mode: settings.grillMode }));
    },
    [intent, settings.grillMode],
  );

  const phase = !interview ? 'dump' : interview.status === 'done' ? 'done' : 'grill';

  // LLM grill mode: whenever no question is pending, ask the model for the next one.
  const needsLlmQuestion = interview?.mode === 'llm' && interview.status === 'asking' && !interview.current;
  useEffect(() => {
    if (!needsLlmQuestion || !interview) return;
    let cancelled = false;
    setLlmLoading(true);
    setLlmError(null);
    nextLlmQuestion(interview, {
      provider: settings.provider,
      apiKey: settings.apiKeys[settings.provider] ?? '',
      model: settings.model,
    })
      .then((next) => {
        if (!cancelled) setInterview(next);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLlmError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLlmLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Re-run only when a new question is needed (decision count changes) or on retry, not on every render.
  }, [needsLlmQuestion, interview?.decisions.length, settings, retry]);

  const dictation = useDictation({
    lang: settings.lang,
    whisperKey: settings.useWhisper ? settings.apiKeys.openai : undefined,
    onFinal: (text) => {
      if (phase === 'grill') return setInterview((s) => (s ? applyVoiceAnswer(s, text) : s));
      if (parseVoiceCommand(text)?.type === 'finish') return startGrill(dump);
      const cleaned = cleanTranscript(text);
      if (cleaned) setDump((d) => (d.trim() ? `${d.trim()} ${cleaned}` : cleaned));
    },
  });

  useHotkeys({ onPushStart: dictation.start, onPushEnd: dictation.stop, onToggle: dictation.toggle });

  const compileInput = useMemo(
    () => (interview ? { raw: interview.raw, analysis: interview.analysis, decisions: interview.decisions } : null),
    [interview],
  );
  const prompt = useMemo(() => (compileInput ? compile(format, compileInput) : ''), [compileInput, format]);
  const title = useMemo(() => (compileInput ? buildSpecModel(compileInput).title : ''), [compileInput]);
  const quality = useMemo(() => compareQuality(interview?.raw ?? '', prompt), [interview?.raw, prompt]);

  // Save to history once the spec is finished; later format switches update the same entry.
  useEffect(() => {
    if (phase !== 'done' || !interview) return;
    const entry = addHistory({
      id: historyId.current ?? undefined,
      title,
      intent: interview.analysis.intent,
      raw: interview.raw,
      decisions: interview.decisions,
      format,
      prompt,
      score: quality.after.overall,
    });
    historyId.current = entry.id;
    setHistory(loadHistory());
  }, [phase, interview, format, prompt, title, quality.after.overall]);

  const openHistory = (e: HistoryEntry) => {
    const s = startInterview(e.raw, { intent: e.intent });
    historyId.current = e.id;
    setDump(e.raw);
    setFormat(e.format);
    setInterview({ ...s, decisions: e.decisions, current: null, queue: [], status: 'done' });
  };

  const reset = () => {
    setInterview(null);
    setDump('');
    historyId.current = null;
  };

  const act = (fn: (s: InterviewState) => InterviewState) => setInterview((s) => (s ? fn(s) : s));

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="size-8" />
            <div>
              <h1 className="text-lg font-semibold">Better Prompt</h1>
              <p className="text-xs text-zinc-500">Speak it. Get grilled. Ship a sharp prompt.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400">
              {settings.grillMode === 'local' ? 'Local grill' : `LLM grill · ${settings.provider}`}
            </span>
            {phase !== 'dump' && (
              <button type="button" onClick={reset} className="rounded-lg px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-100">
                New prompt
              </button>
            )}
            <button type="button" onClick={() => setSettingsOpen(true)} className="rounded-lg border border-zinc-800 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-900">
              Settings
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <MicBar dictation={dictation} />
          {phase === 'dump' && (
            <TranscriptEditor
              value={dump}
              onChange={setDump}
              intent={intent}
              onIntentChange={setIntent}
              onStart={() => startGrill(dump)}
              onSaveTemplate={(name) => {
                saveCustomTemplate({ name, intent: intent === 'auto' ? detectIntent(dump) : intent, starter: dump });
                setTemplates(allTemplates());
              }}
            />
          )}
          {phase === 'grill' && interview && (
            <InterviewPanel
              state={interview}
              loading={llmLoading}
              error={llmError}
              onChoose={(i) => act((s) => chooseOption(s, i))}
              onAnswer={(t) => act((s) => answer(s, t))}
              onSkip={() => act(skip)}
              onDelegate={() => act(delegate)}
              onUndo={() => act(undo)}
              onFinish={() => act(finish)}
              onRetry={() => setRetry((n) => n + 1)}
              listening={dictation.state === 'listening'}
              onVoiceAnswer={dictation.toggle}
            />
          )}
          {phase === 'done' && interview && (
            <>
              <PromptPreview title={title} prompt={prompt} format={format} onFormatChange={setFormat} quality={quality} />
              <button type="button" onClick={() => act(undo)} disabled={!interview.decisions.length} className="text-sm text-zinc-400 hover:text-zinc-200 disabled:opacity-30">
                ← Back to the interview
              </button>
            </>
          )}
        </div>

        <div className="space-y-6">
          {interview && <DecisionTree state={interview} />}
          <HistoryPanel
            history={history}
            templates={templates}
            onOpen={openHistory}
            onDelete={(id) => {
              removeHistory(id);
              setHistory(loadHistory());
            }}
            onUseTemplate={(t) => {
              reset();
              setDump(t.starter);
              setIntent(t.intent);
            }}
            onDeleteTemplate={(id) => {
              deleteCustomTemplate(id);
              setTemplates(allTemplates());
            }}
          />
        </div>
      </main>

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(s) => {
          setSettings(s);
          saveSettings(s);
          setSettingsOpen(false);
        }}
      />
    </div>
  );
}
