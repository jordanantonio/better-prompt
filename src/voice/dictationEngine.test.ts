import { DictationEngine } from './dictationEngine';
import type { SpeechRecognitionEventLike, SpeechRecognitionLike } from './speech';

class FakeRecognition implements SpeechRecognitionLike {
  static instances: FakeRecognition[] = [];
  continuous = false;
  interimResults = false;
  lang = '';
  onresult: SpeechRecognitionLike['onresult'] = null;
  onerror: SpeechRecognitionLike['onerror'] = null;
  onend: SpeechRecognitionLike['onend'] = null;
  starts = 0;
  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {
    this.starts++;
  }
  stop() {
    this.onend?.();
  }
  abort() {}
  emit(results: { text: string; final: boolean }[], resultIndex = 0) {
    const e: SpeechRecognitionEventLike = {
      resultIndex,
      results: results.map((r) => Object.assign([{ transcript: r.text, confidence: 0.9 }], { isFinal: r.final })),
    };
    this.onresult?.(e);
  }
}

beforeEach(() => {
  FakeRecognition.instances = [];
});

describe('DictationEngine', () => {
  it('reports unsupported when no recognizer exists', () => {
    const states: string[] = [];
    const engine = new DictationEngine({ onState: (s) => states.push(s) }, null);
    engine.start();
    expect(engine.supported).toBe(false);
    expect(states).toEqual(['unsupported']);
  });

  it('streams interim and final text', () => {
    const finals: string[] = [];
    const interims: string[] = [];
    const engine = new DictationEngine({ onFinal: (t) => finals.push(t), onInterim: (t) => interims.push(t) }, FakeRecognition);
    engine.start();
    const rec = FakeRecognition.instances[0];
    expect(rec.continuous).toBe(true);
    rec.emit([{ text: ' build a ', final: false }]);
    rec.emit([{ text: 'build a login page ', final: true }, { text: 'with', final: false }]);
    expect(finals).toEqual(['build a login page']);
    expect(interims).toEqual(['build a', 'with']);
  });

  it('auto-restarts after the browser ends a session while listening', () => {
    const engine = new DictationEngine({}, FakeRecognition);
    engine.start();
    const rec = FakeRecognition.instances[0];
    rec.onend?.();
    expect(rec.starts).toBe(2);
    expect(engine.current).toBe('listening');
  });

  it('pauses without restarting and resumes with a fresh session', () => {
    const engine = new DictationEngine({}, FakeRecognition);
    engine.start();
    engine.pause();
    expect(engine.current).toBe('paused');
    expect(FakeRecognition.instances[0].starts).toBe(1);
    engine.resume();
    expect(engine.current).toBe('listening');
    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it('surfaces permission errors but ignores no-speech', () => {
    const errors: string[] = [];
    const engine = new DictationEngine({ onError: (m) => errors.push(m) }, FakeRecognition);
    engine.start();
    const rec = FakeRecognition.instances[0];
    rec.onerror?.({ error: 'no-speech' });
    expect(engine.current).toBe('listening');
    rec.onerror?.({ error: 'not-allowed' });
    expect(errors).toEqual(['Microphone permission was denied.']);
    expect(engine.current).toBe('error');
  });
});
