import { getDatabase } from './schema';
import type { LLMProvider } from '../../constants';

export interface AppSettings {
  llm_provider: LLMProvider;
  llm_api_key: string;
  llm_model: string;
  ollama_base_url: string;
  theme: 'system' | 'light' | 'dark';
  language: string;
  onboarding_complete: string;
  user_name: string;
  user_avatar_seed: string;
}

export async function getSetting(key: keyof AppSettings): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: keyof AppSettings, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

export async function getAllSettings(): Promise<Partial<AppSettings>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT * FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<AppSettings>;
}

export async function clearAllSettings(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM settings');
}
