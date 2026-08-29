import type { SpeechRecognitionCtor, SpeechRecognitionEventLike, SpeechRecognitionLike } from './speech';

export type DictationState = 'idle' | 'listening' | 'paused' | 'unsupported' | 'error';

export interface DictationHandlers {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onState?: (state: DictationState) => void;
  onError?: (message: string) => void;
}

export function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, SpeechRecognitionCtor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied.',
  'service-not-allowed': 'Speech service is not allowed in this browser.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs a network connection in this browser.',
};

/**
 * Continuous dictation over the Web Speech API. Browsers end a session after
 * silence, so we transparently restart until the user stops or pauses.
 */
export class DictationEngine {
  private rec: SpeechRecognitionLike | null = null;
  private state: DictationState = 'idle';

  constructor(
    private handlers: DictationHandlers = {},
    private Ctor: SpeechRecognitionCtor | null = getSpeechRecognition(),
    private lang = 'en-US',
  ) {
    if (!Ctor) this.state = 'unsupported';
  }

  get current(): DictationState {
    return this.state;
  }

  get supported(): boolean {
    return this.Ctor !== null;
  }

  start(): void {
    if (!this.Ctor) return this.setState('unsupported');
    if (this.state === 'listening') return;
    const rec = new this.Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = this.lang;
    rec.onresult = (e) => this.handleResult(e);
    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      this.handlers.onError?.(ERROR_MESSAGES[e.error] ?? `Speech recognition error: ${e.error}`);
      this.setState('error');
    };
    rec.onend = () => {
      if (this.state === 'listening' && this.rec === rec) rec.start();
    };
    this.rec = rec;
    this.setState('listening');
    rec.start();
  }

  stop(): void {
    this.teardown();
    if (this.state !== 'unsupported') this.setState('idle');
  }

  pause(): void {
    if (this.state !== 'listening') return;
    this.teardown();
    this.setState('paused');
  }

  resume(): void {
    if (this.state === 'paused') this.start();
  }

  private teardown(): void {
    const rec = this.rec;
    this.rec = null;
    rec?.stop();
  }

  private handleResult(e: SpeechRecognitionEventLike): void {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const result = e.results[i];
      const text = result[0]?.transcript ?? '';
      if (result.isFinal) this.handlers.onFinal?.(text.trim());
      else interim += text;
    }
    this.handlers.onInterim?.(interim.trim());
  }

  private setState(s: DictationState): void {
    this.state = s;
    this.handlers.onState?.(s);
  }
}
