import type { LLMProvider, LLMConfig, ChunkSummary } from './interface';
import { openaiProvider } from './openai';
import { anthropicProvider } from './anthropic';
import { geminiProvider } from './gemini';
import { ollamaProvider } from './ollama';
import { getSetting } from '../db/settings';
import type { LLMProvider as ProviderType } from '../../constants';
import { DEFAULT_OLLAMA_URL } from '../../constants';

export * from './interface';
export * from './ollama';

const providers: Record<ProviderType, LLMProvider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
  gemini: geminiProvider,
  ollama: ollamaProvider,
};

export async function getLLMConfig(): Promise<LLMConfig> {
  const [provider, apiKey, model, ollamaBaseUrl] = await Promise.all([
    getSetting('llm_provider'),
    getSetting('llm_api_key'),
    getSetting('llm_model'),
    getSetting('ollama_base_url'),
  ]);

  return {
    provider: provider ?? 'ollama',
    apiKey: apiKey ?? '',
    model: model ?? 'gpt-oss:20b',
    ollamaBaseUrl: ollamaBaseUrl ?? DEFAULT_OLLAMA_URL,
  };
}

export async function summarizeChunk(text: string): Promise<ChunkSummary> {
  const config = await getLLMConfig();
  const provider = providers[config.provider as ProviderType] ?? ollamaProvider;
  return provider.summarizeChunk(text, config);
}

export async function testLLMConnection(config: LLMConfig): Promise<boolean> {
  const provider = providers[config.provider as ProviderType] ?? ollamaProvider;
  return provider.testConnection(config);
}
