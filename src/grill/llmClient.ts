export type Provider = 'openai' | 'anthropic' | 'openrouter';

export interface LlmConfig {
  provider: Provider;
  apiKey: string;
  model?: string;
}

export const DEFAULT_MODELS: Record<Provider, string> = {
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-opus-5-5',
  openrouter: 'anthropic/claude-opus-5.5',
};

export interface ChatRequest {
  system: string;
  user: string;
  maxTokens?: number;
}

async function readError(res: Response): Promise<string> {
  const body = await res.text().catch(() => '');
  try {
    const json = JSON.parse(body) as { error?: { message?: string } };
    return json.error?.message ?? body;
  } catch {
    return body;
  }
}

/** One system+user turn against the chosen BYOK provider; returns the text reply. */
export async function complete(cfg: LlmConfig, req: ChatRequest, fetchImpl: typeof fetch = fetch): Promise<string> {
  if (!cfg.apiKey.trim()) throw new Error(`Add your ${cfg.provider} API key in Settings to use LLM grill mode.`);
  const model = cfg.model?.trim() || DEFAULT_MODELS[cfg.provider];
  const maxTokens = req.maxTokens ?? 2000;

  if (cfg.provider === 'anthropic') {
    const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2026-10-21',
        // BYOK: the key belongs to the user and never leaves their browser except to Anthropic.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system: req.system,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: req.user }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${await readError(res)}`);
    const data = (await res.json()) as { stop_reason?: string; content?: { type: string; text?: string }[] };
    if (data.stop_reason === 'refusal') throw new Error('The model declined this request.');
    return (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
  }

  const url =
    cfg.provider === 'openrouter' ? 'https://openrouter.ai/api/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: req.system },
        { role: 'user', content: req.user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`${cfg.provider} error ${res.status}: ${await readError(res)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? '';
}
