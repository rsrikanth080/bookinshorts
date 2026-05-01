import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('bookinshorts.db');
  }
  return db;
}

export async function initDatabase(): Promise<void> {
  const database = await getDatabase();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Unknown Author',
      file_path TEXT NOT NULL,
      cover_image_path TEXT,
      total_chunks INTEGER NOT NULL DEFAULT 0,
      current_chunk_index INTEGER NOT NULL DEFAULT 0,
      processing_status TEXT NOT NULL DEFAULT 'pending',
      processing_progress REAL NOT NULL DEFAULT 0,
      processing_error TEXT,
      is_scanned INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chunks (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      original_text TEXT NOT NULL,
      summary_title TEXT,
      summary_text TEXT,
      key_quote TEXT,
      chapter_label TEXT,
      page_range_start INTEGER,
      page_range_end INTEGER,
      estimated_read_minutes INTEGER DEFAULT 4,
      is_bookmarked INTEGER NOT NULL DEFAULT 0,
      processing_status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chunks_book_id ON chunks(book_id);
    CREATE INDEX IF NOT EXISTS idx_chunks_status ON chunks(processing_status);
    CREATE INDEX IF NOT EXISTS idx_books_updated ON books(updated_at);
  `);

  // Run migrations for existing databases
  try {
    await database.execAsync(`ALTER TABLE books ADD COLUMN processing_error TEXT;`);
  } catch {
    // Column already exists — ignore
  }
}
