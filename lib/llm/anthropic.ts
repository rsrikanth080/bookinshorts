import type { LLMProvider, LLMConfig, ChunkSummary } from './interface';
import { SUMMARIZE_SYSTEM_PROMPT, parseChunkSummary } from './interface';

export const anthropicProvider: LLMProvider = {
  async summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey ?? '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model || 'claude-3-haiku-20240307',
        max_tokens: 400,
        system: SUMMARIZE_SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: `Summarize this passage:\n\n${text}` },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Anthropic error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const raw = data.content?.[0]?.text ?? '';
    return parseChunkSummary(raw);
  },

  async testConnection(config: LLMConfig): Promise<boolean> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey ?? '',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.model || 'claude-3-haiku-20240307',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
