import { getDatabase } from './schema';

export interface Book {
  id: string;
  title: string;
  author: string;
  file_path: string;
  cover_image_path: string | null;
  total_chunks: number;
  current_chunk_index: number;
  processing_status: 'pending' | 'extracting' | 'chunking' | 'summarizing' | 'done' | 'failed';
  processing_progress: number;
  processing_error: string | null;
  is_scanned: number;
  created_at: number;
  updated_at: number;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export async function createBook(data: {
  title: string;
  author?: string;
  file_path: string;
}): Promise<Book> {
  const db = await getDatabase();
  const now = Date.now();
  const id = generateId();

  await db.runAsync(
    `INSERT INTO books (id, title, author, file_path, cover_image_path, total_chunks, current_chunk_index, processing_status, processing_progress, processing_error, is_scanned, created_at, updated_at)
     VALUES (?, ?, ?, ?, NULL, 0, 0, 'pending', 0, NULL, 0, ?, ?)`,
    [id, data.title, data.author ?? 'Unknown Author', data.file_path, now, now]
  );

  return (await getBook(id))!;
}

export async function getBook(id: string): Promise<Book | null> {
  const db = await getDatabase();
  return await db.getFirstAsync<Book>('SELECT * FROM books WHERE id = ?', [id]);
}

export async function getAllBooks(): Promise<Book[]> {
  const db = await getDatabase();
  return await db.getAllAsync<Book>('SELECT * FROM books ORDER BY updated_at DESC');
}

export async function searchBooks(query: string): Promise<Book[]> {
  const db = await getDatabase();
  const q = `%${query}%`;
  return await db.getAllAsync<Book>(
    'SELECT * FROM books WHERE title LIKE ? OR author LIKE ? ORDER BY updated_at DESC',
    [q, q]
  );
}

export async function updateBook(id: string, updates: Partial<Book>): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  const entries = Object.entries({ ...updates, updated_at: now }).filter(
    ([key]) => key !== 'id' && key !== 'created_at'
  );
  const setClauses = entries.map(([key]) => `${key} = ?`).join(', ');
  const values = entries.map(([, val]) => val);
  await db.runAsync(`UPDATE books SET ${setClauses} WHERE id = ?`, [...values, id]);
}

export async function deleteBook(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM books WHERE id = ?', [id]);
}

export async function getMostRecentBook(): Promise<Book | null> {
  const db = await getDatabase();
  return await db.getFirstAsync<Book>(
    `SELECT * FROM books WHERE processing_status = 'done' AND current_chunk_index > 0
     ORDER BY updated_at DESC LIMIT 1`
  );
}
