const PREFERRED_MIME = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];

export function pickMimeType(isSupported: (t: string) => boolean = (t) => MediaRecorder.isTypeSupported(t)): string {
  return PREFERRED_MIME.find(isSupported) ?? '';
}

export interface AudioRecorder {
  stream: MediaStream;
  /** Stop recording and resolve with the captured audio. */
  stop(): Promise<Blob>;
  cancel(): void;
}

/** Capture microphone audio with MediaRecorder for later transcription. */
export async function startRecording(): Promise<AudioRecorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.start(250);
  const release = () => stream.getTracks().forEach((t) => t.stop());
  return {
    stream,
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
        };
        recorder.stop();
      }),
    cancel: () => {
      recorder.onstop = null;
      if (recorder.state !== 'inactive') recorder.stop();
      release();
    },
  };
}

export interface WhisperOptions {
  apiKey: string;
  model?: string;
  /** Domain vocabulary hint, e.g. project identifiers, improves accuracy. */
  prompt?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

const EXT: Record<string, string> = { 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };

/** Transcribe audio with OpenAI's transcription endpoint (bring your own key). */
export async function transcribeWithWhisper(audio: Blob, opts: WhisperOptions): Promise<string> {
  if (!opts.apiKey.trim()) throw new Error('An OpenAI API key is required for Whisper transcription.');
  if (audio.size === 0) return '';
  const type = audio.type.split(';')[0] || 'audio/webm';
  const form = new FormData();
  form.append('file', audio, `dictation.${EXT[type] ?? 'webm'}`);
  form.append('model', opts.model ?? 'whisper-1');
  form.append('response_format', 'json');
  if (opts.prompt) form.append('prompt', opts.prompt);
  const res = await (opts.fetchImpl ?? fetch)(`${opts.baseUrl ?? 'https://api.openai.com/v1'}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${opts.apiKey}` },
    body: form,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Whisper transcription failed (${res.status}): ${detail.slice(0, 200)}`);
  }
  const data = (await res.json()) as { text?: string };
  return (data.text ?? '').trim();
}
