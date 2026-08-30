/** RMS level of 8-bit time-domain samples (128 = silence), mapped to 0–1. */
export function rmsLevel(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = (samples[i] - 128) / 128;
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / samples.length));
}

/** Downsample a waveform into `bars` peak magnitudes in 0–1 for drawing. */
export function toBars(samples: ArrayLike<number>, bars: number): number[] {
  const out: number[] = [];
  const step = samples.length / bars;
  for (let b = 0; b < bars; b++) {
    let peak = 0;
    const end = Math.min(samples.length, Math.floor((b + 1) * step));
    for (let i = Math.floor(b * step); i < end; i++) peak = Math.max(peak, Math.abs(samples[i] - 128) / 128);
    out.push(peak);
  }
  return out;
}

/** Exponential smoothing so the meter does not flicker. */
export function smooth(prev: number, next: number, factor = 0.3): number {
  return prev + (next - prev) * factor;
}

export interface AudioMeter {
  /** Current smoothed level 0–1. */
  level(): number;
  /** Latest raw time-domain samples. */
  waveform(): Uint8Array;
  stop(): void;
}

/** Live level meter over a MediaStream using a Web Audio AnalyserNode. */
export function createAudioMeter(stream: MediaStream, fftSize = 1024): AudioMeter {
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = fftSize;
  source.connect(analyser);
  const buf = new Uint8Array(analyser.fftSize);
  let level = 0;
  return {
    level() {
      analyser.getByteTimeDomainData(buf);
      level = smooth(level, rmsLevel(buf));
      return level;
    },
    waveform() {
      analyser.getByteTimeDomainData(buf);
      return buf;
    },
    stop() {
      source.disconnect();
      void ctx.close();
    },
  };
}
