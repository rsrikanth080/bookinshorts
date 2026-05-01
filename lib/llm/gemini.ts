import type { LLMProvider, LLMConfig, ChunkSummary } from './interface';
import { SUMMARIZE_SYSTEM_PROMPT, parseChunkSummary } from './interface';

export const geminiProvider: LLMProvider = {
  async summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary> {
    const model = config.model || 'gemini-1.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SUMMARIZE_SYSTEM_PROMPT }] },
        contents: [
          { role: 'user', parts: [{ text: `Summarize this passage:\n\n${text}` }] },
        ],
        generationConfig: { maxOutputTokens: 400, temperature: 0.7 },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini error ${response.status}: ${err}`);
    }

    const data = await response.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return parseChunkSummary(raw);
  },

  async testConnection(config: LLMConfig): Promise<boolean> {
    try {
      const model = config.model || 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
          generationConfig: { maxOutputTokens: 5 },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
