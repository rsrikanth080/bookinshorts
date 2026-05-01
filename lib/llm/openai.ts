import type { LLMProvider, LLMConfig, ChunkSummary } from './interface';
import { SUMMARIZE_SYSTEM_PROMPT, parseChunkSummary } from './interface';

export const openaiProvider: LLMProvider = {
  async summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SUMMARIZE_SYSTEM_PROMPT },
          { role: 'user', content: `Summarize this passage:\n\n${text}` },
        ],
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content ?? '';
    return parseChunkSummary(raw);
  },

  async testConnection(config: LLMConfig): Promise<boolean> {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${config.apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
