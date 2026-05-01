import { useState, useEffect, useCallback } from 'react';
import { getAllSettings, setSetting, clearAllSettings } from '../db/settings';
import type { AppSettings } from '../db/settings';
import type { LLMProvider } from '../../constants';

export function useSettings() {
  const [settings, setSettings] = useState<Partial<AppSettings>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const all = await getAllSettings();
    setSettings(all);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateSetting = useCallback(async (key: keyof AppSettings, value: string) => {
    await setSetting(key, value);
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetApp = useCallback(async () => {
    await clearAllSettings();
    const { getAllBooks } = await import('../db/books');
    const { deleteBook } = await import('../db/books');
    const books = await getAllBooks();
    for (const b of books) await deleteBook(b.id);
    setSettings({});
  }, []);

  return { settings, loading, updateSetting, resetApp, reload: load };
}
