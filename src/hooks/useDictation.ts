import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioMeter, type AudioMeter } from '../voice/audioMeter';
import { DictationEngine, type DictationState } from '../voice/dictationEngine';
import { startRecording, transcribeWithWhisper, type AudioRecorder } from '../voice/whisperAdapter';

export interface DictationOptions {
  lang?: string;
  /** When set, record audio and transcribe with Whisper on stop instead of live recognition. */
  whisperKey?: string;
  /** Called with each finalized utterance. */
  onFinal: (text: string) => void;
}

export interface Dictation {
  state: DictationState | 'transcribing';
  interim: string;
  error: string | null;
  meter: AudioMeter | null;
  supported: boolean;
  start: () => void;
  stop: () => void;
  toggle: () => void;
  pause: () => void;
  resume: () => void;
}

/** Mic lifecycle for the studio: speech recognition or Whisper capture, plus a live level meter. */
export function useDictation({ lang = 'en-US', whisperKey, onFinal }: DictationOptions): Dictation {
  const [state, setState] = useState<Dictation['state']>('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [meter, setMeter] = useState<AudioMeter | null>(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;
  const engineRef = useRef<DictationEngine | null>(null);
  const recorderRef = useRef<AudioRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const engine = new DictationEngine(
      {
        onInterim: setInterim,
        onFinal: (t) => t && onFinalRef.current(t),
        onState: setState,
        onError: setError,
      },
      undefined,
      lang,
    );
    engineRef.current = engine;
    return () => engine.stop();
  }, [lang]);

  const releaseMeter = useCallback(() => {
    setMeter((m) => {
      m?.stop();
      return null;
    });
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      if (whisperKey) {
        const rec = await startRecording();
        recorderRef.current = rec;
        setMeter(createAudioMeter(rec.stream));
        setState('listening');
        return;
      }
      if (!engineRef.current?.supported) {
        setError('Live dictation needs Chrome, Edge or Safari. Add an OpenAI key in Settings to use Whisper instead.');
        setState('unsupported');
        return;
      }
      engineRef.current.start();
      // Separate stream just for the visualizer; recognition owns its own capture.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMeter(createAudioMeter(stream));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setState('error');
    }
  }, [whisperKey]);

  const stop = useCallback(async () => {
    releaseMeter();
    setInterim('');
    const rec = recorderRef.current;
    if (rec) {
      recorderRef.current = null;
      setState('transcribing');
      try {
        const text = await transcribeWithWhisper(await rec.stop(), { apiKey: whisperKey ?? '' });
        if (text) onFinalRef.current(text);
        setState('idle');
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setState('error');
      }
      return;
    }
    engineRef.current?.stop();
  }, [releaseMeter, whisperKey]);

  const listening = state === 'listening';
  const toggle = useCallback(() => void (listening ? stop() : start()), [listening, start, stop]);

  useEffect(() => () => {
    recorderRef.current?.cancel();
    releaseMeter();
  }, [releaseMeter]);

  return {
    state,
    interim,
    error,
    meter,
    supported: !!whisperKey || !!engineRef.current?.supported,
    start: () => void start(),
    stop: () => void stop(),
    toggle,
    pause: () => engineRef.current?.pause(),
    resume: () => engineRef.current?.resume(),
  };
}
