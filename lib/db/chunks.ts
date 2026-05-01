import { getDatabase } from './schema';

export interface Chunk {
  id: string;
  book_id: string;
  chunk_index: number;
  original_text: string;
  summary_title: string | null;
  summary_text: string | null;
  key_quote: string | null;
  chapter_label: string | null;
  page_range_start: number | null;
  page_range_end: number | null;
  estimated_read_minutes: number;
  is_bookmarked: number;
  processing_status: 'pending' | 'processing' | 'done' | 'failed';
  created_at: number;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export async function createChunks(
  bookId: string,
  rawChunks: Array<{
    original_text: string;
    page_range_start?: number;
    page_range_end?: number;
  }>
): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    for (let i = 0; i < rawChunks.length; i++) {
      const chunk = rawChunks[i];
      const id = generateId() + i;
      await db.runAsync(
        `INSERT INTO chunks (id, book_id, chunk_index, original_text, summary_title, summary_text, key_quote, chapter_label, page_range_start, page_range_end, estimated_read_minutes, is_bookmarked, processing_status, created_at)
         VALUES (?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, 4, 0, 'pending', ?)`,
        [id, bookId, i, chunk.original_text, chunk.page_range_start ?? null, chunk.page_range_end ?? null, now]
      );
    }
  });
}

export async function getChunk(id: string): Promise<Chunk | null> {
  const db = await getDatabase();
  return await db.getFirstAsync<Chunk>('SELECT * FROM chunks WHERE id = ?', [id]);
}

export async function getChunksForBook(bookId: string): Promise<Chunk[]> {
  const db = await getDatabase();
  return await db.getAllAsync<Chunk>(
    'SELECT * FROM chunks WHERE book_id = ? ORDER BY chunk_index ASC',
    [bookId]
  );
}

export async function getPendingChunks(bookId: string): Promise<Chunk[]> {
  const db = await getDatabase();
  return await db.getAllAsync<Chunk>(
    `SELECT * FROM chunks WHERE book_id = ? AND processing_status = 'pending' ORDER BY chunk_index ASC`,
    [bookId]
  );
}

/** Fetch only the first `limit` pending chunks (for windowed processing) */
export async function getPendingChunksWindow(bookId: string, limit: number): Promise<Chunk[]> {
  const db = await getDatabase();
  return await db.getAllAsync<Chunk>(
    `SELECT * FROM chunks WHERE book_id = ? AND processing_status = 'pending' ORDER BY chunk_index ASC LIMIT ?`,
    [bookId, limit]
  );
}

export async function getNextPendingChunk(bookId?: string): Promise<Chunk | null> {
  const db = await getDatabase();
  if (bookId) {
    return await db.getFirstAsync<Chunk>(
      `SELECT * FROM chunks WHERE book_id = ? AND processing_status = 'pending' ORDER BY chunk_index ASC LIMIT 1`,
      [bookId]
    );
  }
  return await db.getFirstAsync<Chunk>(
    `SELECT c.* FROM chunks c
     JOIN books b ON c.book_id = b.id
     WHERE c.processing_status = 'pending' AND b.processing_status = 'summarizing'
     ORDER BY c.chunk_index ASC LIMIT 1`
  );
}

export async function updateChunk(id: string, updates: Partial<Chunk>): Promise<void> {
  const db = await getDatabase();
  const entries = Object.entries(updates).filter(([key]) => key !== 'id' && key !== 'created_at');
  if (entries.length === 0) return;
  const setClauses = entries.map(([key]) => `${key} = ?`).join(', ');
  const values = entries.map(([, val]) => val);
  await db.runAsync(`UPDATE chunks SET ${setClauses} WHERE id = ?`, [...values, id]);
}

export async function toggleBookmark(id: string): Promise<boolean> {
  const db = await getDatabase();
  const chunk = await db.getFirstAsync<{ is_bookmarked: number }>(
    'SELECT is_bookmarked FROM chunks WHERE id = ?',
    [id]
  );
  const newValue = chunk?.is_bookmarked ? 0 : 1;
  await db.runAsync('UPDATE chunks SET is_bookmarked = ? WHERE id = ?', [newValue, id]);
  return newValue === 1;
}

export async function getBookmarkedChunks(): Promise<(Chunk & { book_title: string; book_author: string })[]> {
  const db = await getDatabase();
  return await db.getAllAsync<Chunk & { book_title: string; book_author: string }>(
    `SELECT c.*, b.title as book_title, b.author as book_author
     FROM chunks c JOIN books b ON c.book_id = b.id
     WHERE c.is_bookmarked = 1 ORDER BY b.updated_at DESC, c.chunk_index ASC`
  );
}

export async function getDoneChunkCount(bookId: string): Promise<number> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM chunks WHERE book_id = ? AND processing_status = 'done'`,
    [bookId]
  );
  return result?.count ?? 0;
}

export async function getFailedChunkCount(bookId: string): Promise<number> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM chunks WHERE book_id = ? AND processing_status = 'failed'`,
    [bookId]
  );
  return result?.count ?? 0;
}

/** Reset any chunks stuck in 'processing' back to 'pending' so they get retried. */
export async function resetStuckChunks(bookId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE chunks SET processing_status = 'pending' WHERE book_id = ? AND processing_status = 'processing'`,
    [bookId]
  );
}
