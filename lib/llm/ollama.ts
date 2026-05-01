import type { LLMProvider, LLMConfig, ChunkSummary } from './interface';
import { SUMMARIZE_SYSTEM_PROMPT, parseChunkSummary } from './interface';
import { DEFAULT_OLLAMA_URL } from '../../constants';

function buildHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey?.trim()) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }
  return headers;
}

/** Returns a human-readable hint when a network request to Ollama fails */
function networkErrorHint(baseUrl: string): string {
  const isLocalhost = /localhost|127\.0\.0\.1/.test(baseUrl);
  if (isLocalhost) {
    return (
      `Cannot reach Ollama at ${baseUrl}. ` +
      `On a physical Android device, "localhost" means the phone itself — not your computer. ` +
      `Use your computer's local network IP (e.g. http://192.168.x.x:11434) or ` +
      `http://10.0.2.2:11434 if running in an emulator. ` +
      `Make sure Ollama is running and bound to 0.0.0.0 (OLLAMA_HOST=0.0.0.0 ollama serve).`
    );
  }
  return `Cannot reach Ollama at ${baseUrl}. Check that the server is running and the URL is correct.`;
}

export const ollamaProvider: LLMProvider = {
  async summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary> {
    const baseUrl = config.ollamaBaseUrl?.replace(/\/$/, '') || DEFAULT_OLLAMA_URL;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000); // 2-minute timeout

    try {
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/api/chat`, {
          method: 'POST',
          headers: buildHeaders(config.apiKey),
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model || 'gpt-oss:20b',
            stream: false,
            messages: [
              { role: 'system', content: SUMMARIZE_SYSTEM_PROMPT },
              { role: 'user', content: `Summarize this passage:\n\n${text}` },
            ],
            options: { temperature: 0.7, num_predict: 400 },
          }),
        });
      } catch (networkErr: any) {
        // Wrap the generic "Network request failed" with a useful hint
        throw new Error(networkErrorHint(baseUrl));
      }

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`Ollama error ${response.status}: ${err.slice(0, 300)}`);
      }

      const data = await response.json();
      const raw = data.message?.content ?? '';
      return parseChunkSummary(raw);
    } finally {
      clearTimeout(timeout);
    }
  },

  async testConnection(config: LLMConfig): Promise<boolean> {
    try {
      const baseUrl = config.ollamaBaseUrl?.replace(/\/$/, '') || DEFAULT_OLLAMA_URL;
      const response = await fetch(`${baseUrl}/api/tags`, {
        method: 'GET',
        headers: buildHeaders(config.apiKey),
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};

export async function getOllamaModels(baseUrl: string, apiKey?: string): Promise<string[]> {
  try {
    const url = baseUrl.replace(/\/$/, '');
    const response = await fetch(`${url}/api/tags`, {
      headers: buildHeaders(apiKey),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return (data.models ?? []).map((m: { name: string }) => m.name);
  } catch {
    return [];
  }
}
