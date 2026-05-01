export * from './theme';

export const APP_NAME = 'BookInShorts';

export const ONBOARDING_KEY = 'onboarding_complete';

export const PROCESSING_BATCH_SIZE = 5;
export const PROCESSING_DELAY_MS = 1500;

export const CHUNK_MIN_WORDS = 400;
export const CHUNK_MAX_WORDS = 800;

export const LLM_PROVIDERS = ['openai', 'anthropic', 'gemini', 'ollama'] as const;
export type LLMProvider = typeof LLM_PROVIDERS[number];

export const PROVIDER_LABELS: Record<LLMProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Google Gemini',
  ollama: 'Ollama',
};

export const PROVIDER_BADGE: Partial<Record<LLMProvider, string>> = {
  gemini: 'FREE',
};

export const PROVIDER_HINT: Record<LLMProvider, string> = {
  gemini: 'Free tier: 15 req/min · 1M tokens/day — get a key at aistudio.google.com',
  openai: 'Paid API — get a key at platform.openai.com',
  anthropic: 'Paid API — get a key at console.anthropic.com',
  ollama: 'Use ≤20B models (e.g. gpt-oss:20b, qwen3.5:cloud) for cloud. Ollama cloud plans start at $20/mo. Local Ollama is always free.',
};

export const PROVIDER_MODELS: Record<LLMProvider, string[]> = {
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307', 'claude-3-opus-20240229'],
  gemini: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash'],
  // Cloud-compatible models ≤20B — default is gpt-oss:20b
  ollama: ['gpt-oss:20b', 'qwen3.5:cloud', 'qwen3:14b', 'llama3.2', 'llama3.1:8b', 'gemma3:12b', 'phi4', 'mistral', 'qwen2.5:14b', 'deepseek-r1:14b'],
};

export const DEFAULT_OLLAMA_URL = 'http://localhost:11434';
export const OLLAMA_CLOUD_URL = 'https://ollama.com';
export const DEFAULT_OLLAMA_MODEL = 'gpt-oss:20b'; // cloud-compatible ≤20B default
export const FREE_CLOUD_PROVIDER = 'gemini';
export const FREE_CLOUD_MODEL = 'gemini-1.5-flash'; // free tier: 15 RPM, 1M tokens/day
