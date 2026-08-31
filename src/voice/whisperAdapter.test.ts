import { pickMimeType, transcribeWithWhisper } from './whisperAdapter';

describe('pickMimeType', () => {
  it('prefers opus webm, falls back in order', () => {
    expect(pickMimeType(() => true)).toBe('audio/webm;codecs=opus');
    expect(pickMimeType((t) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(pickMimeType(() => false)).toBe('');
  });
});

describe('transcribeWithWhisper', () => {
  const audio = new Blob(['abc'], { type: 'audio/mp4' });

  it('posts multipart audio with the bearer key', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ text: ' hello world ' })));
    const text = await transcribeWithWhisper(audio, { apiKey: 'sk-test', prompt: 'useAuth', fetchImpl });
    expect(text).toBe('hello world');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/audio/transcriptions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
    const form = init.body as FormData;
    expect(form.get('model')).toBe('whisper-1');
    expect(form.get('prompt')).toBe('useAuth');
    expect((form.get('file') as File).name).toBe('dictation.m4a');
  });

  it('requires a key and skips empty audio', async () => {
    await expect(transcribeWithWhisper(audio, { apiKey: ' ' })).rejects.toThrow(/API key/);
    const fetchImpl = vi.fn();
    expect(await transcribeWithWhisper(new Blob([]), { apiKey: 'k', fetchImpl })).toBe('');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('throws with status on API errors', async () => {
    const fetchImpl = vi.fn(async () => new Response('bad key', { status: 401 }));
    await expect(transcribeWithWhisper(audio, { apiKey: 'k', fetchImpl })).rejects.toThrow('(401): bad key');
  });
});
