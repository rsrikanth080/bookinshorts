import { useState, useEffect, useCallback } from 'react';
import { getAllBooks, getMostRecentBook, searchBooks, updateBook } from '../db/books';
import type { Book } from '../db/books';

export function useBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [recentBook, setRecentBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [all, recent] = await Promise.all([getAllBooks(), getMostRecentBook()]);
    setBooks(all);
    setRecentBook(recent);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      const all = await getAllBooks();
      setBooks(all);
      return;
    }
    const results = await searchBooks(query);
    setBooks(results);
  }, []);

  const updateReadPosition = useCallback(async (bookId: string, chunkIndex: number) => {
    await updateBook(bookId, { current_chunk_index: chunkIndex });
    setBooks((prev) =>
      prev.map((b) => b.id === bookId ? { ...b, current_chunk_index: chunkIndex } : b)
    );
  }, []);

  return { books, recentBook, loading, reload: load, search, updateReadPosition };
}
