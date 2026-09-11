import { answer, startInterview } from './interviewEngine';
import { complete } from './llmClient';
import { buildGrillUserMessage, GRILL_SYSTEM_PROMPT } from './grillPrompt';
import { extractJson, nextLlmQuestion, parseGrillReply } from './llmGrill';

const Q = { text: 'Who can export?', facet: 'users', why: 'perm', options: ['Admins', 'Everyone'], recommended: 1 };

describe('extractJson', () => {
  it('handles fences, prose and braces inside strings', () => {
    expect(extractJson('Sure!\n```json\n{"a": "x}y", "b": {"c": 1}}\n```')).toEqual({ a: 'x}y', b: { c: 1 } });
  });
  it('throws without an object', () => {
    expect(() => extractJson('nope')).toThrow(/No JSON/);
    expect(() => extractJson('{"a": 1')).toThrow(/Unterminated/);
  });
});

describe('parseGrillReply', () => {
  it('parses a question', () => {
    const r = parseGrillReply(JSON.stringify({ done: false, question: Q }), 'llm.1');
    expect(r).toEqual({ done: false, question: { id: 'llm.1', ...Q } });
  });

  it('parses done', () => {
    expect(parseGrillReply('{"done": true, "summary": "ok"}', 'x')).toEqual({ done: true, summary: 'ok' });
  });

  it('sanitizes bad facets, options and recommendation', () => {
    const r = parseGrillReply(JSON.stringify({ question: { text: 'Why?', facet: 'vibes', options: ['a', 3, ''], recommended: 9 } }), 'x');
    expect(r.done).toBe(false);
    if (!r.done) {
      expect(r.question.facet).toBe('goal');
      expect(r.question.options).toEqual(['a']);
      expect(r.question.recommended).toBe(0);
    }
  });

  it('rejects a question without text', () => {
    expect(() => parseGrillReply('{"question": {"text": " "}}', 'x')).toThrow(/no question text/);
  });
});

describe('grill prompt', () => {
  it('demands one question and JSON', () => {
    expect(GRILL_SYSTEM_PROMPT).toMatch(/ONE question/);
    expect(GRILL_SYSTEM_PROMPT).toMatch(/"recommended"/);
  });

  it('includes the dump, open branches and decisions', () => {
    let s = startInterview('Add CSV export', { mode: 'llm' });
    s = { ...s, current: { id: 'q', facet: 'users', text: 'Who?', options: [] } };
    s = answer(s, 'admins');
    const msg = buildGrillUserMessage(s.raw, s.analysis, s.decisions);
    expect(msg).toContain('<brain_dump intent="feature">\nAdd CSV export');
    expect(msg).toContain('Q: Who?\n   A: admins');
    expect(msg).toContain('Edge Cases:');
  });
});

describe('complete', () => {
  it('calls anthropic with browser headers and joins text blocks', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'hi' }] }),
    );
    const out = await complete({ provider: 'anthropic', apiKey: 'k' }, { system: 's', user: 'u' }, fetchImpl);
    expect(out).toBe('hi');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    const headers = init.headers as Record<string, string>;
    expect(headers['x-api-key']).toBe('k');
    expect(headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(JSON.parse(init.body as string)).toMatchObject({ model: 'claude-opus-5-5', system: 's' });
  });

  it('surfaces anthropic refusals', async () => {
    const fetchImpl = vi.fn(async () => Response.json({ stop_reason: 'refusal', content: [] }));
    await expect(complete({ provider: 'anthropic', apiKey: 'k' }, { system: '', user: '' }, fetchImpl)).rejects.toThrow(/declined/);
  });

  it('calls openai-compatible providers with a bearer key', async () => {
    const fetchImpl = vi.fn(async () => Response.json({ choices: [{ message: { content: 'yo' } }] }));
    const out = await complete({ provider: 'openrouter', apiKey: 'k', model: 'x/y' }, { system: 's', user: 'u' }, fetchImpl);
    expect(out).toBe('yo');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('openrouter.ai');
    expect(JSON.parse(init.body as string).model).toBe('x/y');
  });

  it('requires a key and reports api error messages', async () => {
    await expect(complete({ provider: 'openai', apiKey: '' }, { system: '', user: '' })).rejects.toThrow(/API key/);
    const fetchImpl = vi.fn(async () => Response.json({ error: { message: 'Invalid key' } }, { status: 401 }));
    await expect(complete({ provider: 'openai', apiKey: 'k' }, { system: '', user: '' }, fetchImpl)).rejects.toThrow(
      'openai error 401: Invalid key',
    );
  });
});

describe('nextLlmQuestion', () => {
  const reply = (body: unknown) => vi.fn(async () => Response.json({ choices: [{ message: { content: JSON.stringify(body) } }] }));
  const cfg = { provider: 'openai' as const, apiKey: 'k' };

  it('pushes the model question', async () => {
    const s = await nextLlmQuestion(startInterview('Add export', { mode: 'llm' }), cfg, reply({ done: false, question: Q }));
    expect(s.current?.text).toBe('Who can export?');
    expect(s.current?.id).toBe('llm.1');
  });

  it('finishes when the model is done', async () => {
    const s = await nextLlmQuestion(startInterview('Add export', { mode: 'llm' }), cfg, reply({ done: true }));
    expect(s.status).toBe('done');
  });

  it('does not call the model while a question is pending', async () => {
    const fetchImpl = reply({ done: true });
    const s = { ...startInterview('x', { mode: 'llm' }), current: { id: 'a', facet: 'goal' as const, text: 't', options: [] } };
    expect(await nextLlmQuestion(s, cfg, fetchImpl)).toBe(s);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
