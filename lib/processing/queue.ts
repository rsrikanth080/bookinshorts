import {
  getPendingChunks,
  getPendingChunksWindow,
  updateChunk,
  getDoneChunkCount,
  getFailedChunkCount,
  resetStuckChunks,
} from '../db/chunks';
import { getBook, updateBook } from '../db/books';
import { summarizeChunk, getLLMConfig, testLLMConnection } from '../llm';
import { PROCESSING_BATCH_SIZE, PROCESSING_DELAY_MS } from '../../constants';

export const SUMMARY_WINDOW_SIZE = 10;      // chunks to generate per window
export const SUMMARY_WINDOW_TRIGGER = 5;    // trigger next window when this many chunks from end

type ProgressCallback = (bookId: string, progress: number, done: number, total: number) => void;

// Per-book processing lock — allows different books to run in parallel
const processingBooks = new Set<string>();

/** Quick pre-flight: returns an error message if LLM is not reachable, or null if OK */
async function checkLLMConfig(): Promise<string | null> {
  try {
    const config = await getLLMConfig();

    const url = config.ollamaBaseUrl ?? '';
    const isLocalhost = /localhost|127\.0\.0\.1/.test(url);
    if (config.provider === 'ollama' && isLocalhost) {
      const ok = await testLLMConnection(config);
      if (!ok) {
        return (
          'Cannot reach Ollama at ' + url + '. ' +
          'On an Android device, "localhost" refers to the phone itself, not your computer. ' +
          'Go to Settings → enter your computer\'s LAN IP (e.g. http://192.168.x.x:11434) ' +
          'or switch to Gemini, Anthropic, or OpenAI.'
        );
      }
    }

    // Cloud Ollama requires an API key
    const isOllamaCloud = config.provider === 'ollama' && /ollama\.com/i.test(url);
    if (isOllamaCloud && !config.apiKey?.trim()) {
      return 'Ollama cloud requires an API key. Go to Settings → add your Ollama cloud API key.';
    }

    if (config.provider !== 'ollama' && !config.apiKey?.trim()) {
      return (
        `No API key configured for ${config.provider}. ` +
        'Go to Settings and enter your API key.'
      );
    }

    return null;
  } catch (err: any) {
    return `Failed to load LLM config: ${err?.message ?? String(err)}`;
  }
}

/**
 * Core processing function — processes up to `limit` pending chunks for a book.
 * Pass limit = Infinity (or omit) to process ALL pending chunks.
 */
async function runProcessing(
  bookId: string,
  limit: number = Infinity,
  onProgress?: ProgressCallback
): Promise<void> {
  if (processingBooks.has(bookId)) return; // already running for this book
  processingBooks.add(bookId);

  try {
    const book = await getBook(bookId);
    if (!book || book.processing_status !== 'summarizing') return;

    // Pre-flight LLM check
    const configError = await checkLLMConfig();
    if (configError) {
      await updateBook(bookId, { processing_status: 'failed', processing_error: configError });
      return;
    }

    // Load config so we can reference the model name in error messages
    const llmConfig = await getLLMConfig();

    // Reset any chunks stuck in 'processing' from a previous crashed run
    await resetStuckChunks(bookId);

    const fetchFn = isFinite(limit)
      ? () => getPendingChunksWindow(bookId, limit)
      : () => getPendingChunks(bookId);

    let pendingChunks = await fetchFn();
    let batchCount = 0;
    let firstError: string | null = null;
    let processedThisRun = 0;

    while (pendingChunks.length > 0 && processedThisRun < limit) {
      // Respect the window limit — don't overshoot
      const remaining = isFinite(limit) ? limit - processedThisRun : pendingChunks.length;
      const batch = pendingChunks.slice(0, Math.min(PROCESSING_BATCH_SIZE, remaining));

      for (const chunk of batch) {
        try {
          await updateChunk(chunk.id, { processing_status: 'processing' });

          const summary = await summarizeChunk(chunk.original_text);

          await updateChunk(chunk.id, {
            processing_status: 'done',
            summary_title: summary.summary_title,
            summary_text: summary.summary_text,
            key_quote: summary.key_quote,
            chapter_label: summary.chapter_label,
            estimated_read_minutes: summary.estimated_read_minutes,
          });

          processedThisRun++;

          const doneCount = await getDoneChunkCount(bookId);
          const progress = book.total_chunks > 0 ? doneCount / book.total_chunks : 0;
          await updateBook(bookId, { processing_progress: progress });
          onProgress?.(bookId, progress, doneCount, book.total_chunks);
        } catch (err: any) {
          const msg = err?.message ?? String(err);
          console.warn(`Chunk ${chunk.id} failed:`, msg);
          if (!firstError) firstError = msg;
          await updateChunk(chunk.id, { processing_status: 'failed' });

          // If this is a fatal network/config/model error, bail out immediately
          // rather than wasting API calls on every remaining chunk
          const isModelNotFound = /404|model.*not found|not found.*model/i.test(msg);
          const isFatal =
            isModelNotFound ||
            /cannot reach|no api key|network request failed|connection refused/i.test(msg);

          if (isFatal) {
            const displayMsg = isModelNotFound
              ? msg + '\n\nRun: ollama pull ' + (llmConfig.model ?? 'MODEL_NAME') + '\n…then retry.'
              : msg;
            const remaining2 = await getPendingChunks(bookId);
            for (const r of remaining2) {
              await updateChunk(r.id, { processing_status: 'failed' });
            }
            await updateBook(bookId, { processing_status: 'failed', processing_error: displayMsg });
            return;
          }
        }
      }

      batchCount++;
      if (batchCount % PROCESSING_BATCH_SIZE === 0) {
        await delay(PROCESSING_DELAY_MS);
      }

      pendingChunks = await fetchFn();
      // For windowed mode, stop after processing `limit` chunks even if more pending
      if (isFinite(limit) && processedThisRun >= limit) break;
    }

    // Determine final book status
    const finalDone = await getDoneChunkCount(bookId);
    const finalFailed = await getFailedChunkCount(bookId);
    const allProcessed = finalDone + finalFailed >= book.total_chunks;

    if (allProcessed && finalDone > 0) {
      await updateBook(bookId, { processing_status: 'done', processing_progress: 1, processing_error: null });
    } else if (allProcessed && finalDone === 0) {
      await updateBook(bookId, {
        processing_status: 'failed',
        processing_error: firstError ?? 'All chunks failed to summarize. Check your AI settings.',
      });
    }
    // else: still has pending chunks from future windows — stay 'summarizing'
  } finally {
    processingBooks.delete(bookId);
  }
}

/**
 * Process the next window of chunks (default: 10).
 * Called on first import and each time the user triggers the next window.
 */
export async function processBookChunksWindow(
  bookId: string,
  windowSize: number = SUMMARY_WINDOW_SIZE,
  onProgress?: ProgressCallback
): Promise<void> {
  return runProcessing(bookId, windowSize, onProgress);
}

/**
 * Process ALL remaining pending chunks for a book.
 * Used for retry after failure, and resume on app foreground.
 */
export async function processBookChunks(
  bookId: string,
  onProgress?: ProgressCallback
): Promise<void> {
  return runProcessing(bookId, Infinity, onProgress);
}

/**
 * Re-generate the summary for a single chunk.
 * Resets it to 'processing', calls the LLM, saves the result.
 * Throws if the LLM call fails so the caller can surface the error.
 */
export async function retryChunk(chunkId: string): Promise<void> {
  const { getChunk } = await import('../db/chunks');
  const chunk = await getChunk(chunkId);
  if (!chunk) throw new Error('Chunk not found');

  await updateChunk(chunkId, { processing_status: 'processing' });

  try {
    const summary = await summarizeChunk(chunk.original_text || '(no text extracted — please check the PDF)');
    await updateChunk(chunkId, {
      processing_status: 'done',
      summary_title: summary.summary_title,
      summary_text: summary.summary_text,
      key_quote: summary.key_quote,
      chapter_label: summary.chapter_label,
      estimated_read_minutes: summary.estimated_read_minutes,
    });
  } catch (err) {
    await updateChunk(chunkId, { processing_status: 'failed' });
    throw err;
  }
}

export async function resumeAllPendingBooks(): Promise<void> {
  const { getAllBooks } = await import('../db/books');
  const books = await getAllBooks();
  const summarizingBooks = books.filter((b) => b.processing_status === 'summarizing');

  for (const book of summarizingBooks) {
    // Resume with next window — fire and forget
    processBookChunksWindow(book.id).catch(console.warn);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
