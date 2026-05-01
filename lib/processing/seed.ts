// Seeds the Getting Started Guide as a pre-summarized demo book
import { getAllBooks, createBook, updateBook } from '../db/books';
import { createChunks, updateChunk, getDoneChunkCount } from '../db/chunks';
import { getChunksForBook } from '../db/chunks';

const GUIDE_CHUNKS = [
  {
    chapter_label: 'Getting Started',
    summary_title: 'Welcome to BookInShorts',
    summary_text: 'BookInShorts transforms any PDF into a swipeable feed of AI-generated summaries. Upload a book, and within minutes you\'ll have bite-sized insights at your fingertips.',
    key_quote: 'The best books are the ones you actually finish — and now you will.',
    original_text: `Welcome to BookInShorts — your personal AI reading curator.

BookInShorts transforms any PDF into a swipeable feed of AI-generated summaries. Upload a book, and within minutes you'll have bite-sized insights at your fingertips.

This guide will walk you through the core features so you can get the most out of the app from day one.

How It Works:
1. Upload any PDF from your device or via a direct URL
2. BookInShorts automatically extracts the text and splits it into chapters
3. Your chosen AI provider (Ollama, OpenAI, Anthropic, or Gemini) generates smart summaries
4. Swipe through the summary cards like a social feed
5. Bookmark your favourite insights for later`,
  },
  {
    chapter_label: 'Feature: Reader',
    summary_title: 'The Swipe-to-Read Experience',
    summary_text: 'Each card shows a chapter summary with a title, key insight, and the estimated reading time. Swipe up to move forward, swipe down to go back. The progress bar at the top tracks how far you\'ve come.',
    key_quote: 'Reading is no longer a commitment — it\'s a conversation with ideas.',
    original_text: `The Reader is the heart of BookInShorts.

Each card shows:
- A chapter label (e.g. "Chapter 1: The Foundation")
- A bold summary headline
- 2-3 sentences capturing the core idea
- Author name and estimated reading time
- A bookmark icon (top right) to save this insight

Navigation:
- Swipe UP to advance to the next summary
- Swipe DOWN to go back
- Tap the open-in-new icon to read the full original text for that section
- Tap the bookmark icon to save a card to your Bookmarks collection

Progress:
The segmented progress bar at the top of each card shows how far through the book you are. When you close the reader, your position is automatically saved.`,
  },
  {
    chapter_label: 'Feature: AI Setup',
    summary_title: 'Choosing Your AI Provider',
    summary_text: 'BookInShorts supports four AI providers: Ollama (local, free), OpenAI, Anthropic, and Google Gemini. Ollama is recommended for privacy — it runs entirely on your own machine.',
    key_quote: 'Your data, your AI, your library — no subscriptions required.',
    original_text: `BookInShorts works with four AI providers:

Ollama (Recommended for privacy):
- Runs 100% locally on your Mac or PC
- Free — no API costs
- Requires Ollama to be running on the same WiFi network
- Set the Base URL to your machine's local IP (e.g. http://192.168.1.x:11434)
- Supports models like llama3, mistral, phi3, gemma2

OpenAI:
- Fast and high quality
- Requires an OpenAI API key
- GPT-4o-mini is the most cost-effective choice

Anthropic:
- Claude models — excellent at literary summarization
- Requires an Anthropic API key

Google Gemini:
- Gemini 1.5 Flash is very fast and affordable
- Requires a Google AI Studio API key

You can switch providers anytime in Settings → LLM Engine Settings.`,
  },
  {
    chapter_label: 'Feature: Bookmarks',
    summary_title: 'Building Your Wisdom Collection',
    summary_text: 'Every time you bookmark a card, the key quote and insight are saved to your personal collection. The Bookmarks tab organises saved insights by book, so you can quickly find and revisit your best finds.',
    key_quote: 'A highlight you can find later is worth a hundred notes you can\'t.',
    original_text: `The Bookmarks tab is your personal wisdom archive.

How to bookmark:
- While reading, tap the bookmark icon in the top-right corner of any card
- Or tap the bookmark icon in the card's bottom-right action bar

What gets saved:
- The chapter label
- The summary title and text
- The key quote (a memorable pull-quote from the original text)
- A link to read the full original passage

Organisation:
- Bookmarks are grouped by book
- Tap any bookmark to open the full content view
- The "Continue Reading" section at the bottom of the Bookmarks tab takes you back to your library

Tip: Use bookmarks like a highlight reel — capture the ideas that stop you mid-swipe.`,
  },
  {
    chapter_label: 'Tips & Tricks',
    summary_title: 'Getting the Most Out of BookInShorts',
    summary_text: 'For best results, use text-based PDFs rather than scanned images. If you do have a scanned book, BookInShorts will automatically detect and OCR it — though this takes longer. The app saves your reading position automatically.',
    key_quote: 'The art of reading is the art of knowing what to skip — let AI be your guide.',
    original_text: `Tips for the best experience:

PDF Quality:
- Text-based PDFs produce the best summaries. These are PDFs where you can select and copy text in a standard PDF viewer.
- Scanned PDFs (photos of book pages) are supported via OCR but take significantly longer to process and may have lower accuracy.

Large Books:
- A 300-page book produces 40-60 summary cards
- Processing happens in the background — you can close the app and come back later
- Cards are shown as soon as they're ready, so you can start reading while processing continues

Organisation:
- Rename books by long-pressing them in the Library (coming soon)
- Your reading position is saved automatically when you close the reader

Performance:
- For Ollama users, ensure your Mac/PC stays awake during processing
- If summarization seems slow, try a faster model (e.g. llama3 → phi3)
- OpenAI's gpt-4o-mini and Gemini Flash offer the best speed/quality balance

Now go upload your first real book — happy reading!`,
  },
];

export async function seedGettingStartedGuide(): Promise<void> {
  try {
    const books = await getAllBooks();
    const alreadySeeded = books.some((b) => b.title === 'Getting Started Guide');
    if (alreadySeeded) return;

    const book = await createBook({
      title: 'Getting Started Guide',
      author: 'BookInShorts',
      file_path: 'bundled://getting-started',
    });

    await updateBook(book.id, {
      total_chunks: GUIDE_CHUNKS.length,
      processing_status: 'done',
      processing_progress: 1,
    });

    await createChunks(
      book.id,
      GUIDE_CHUNKS.map((c) => ({ original_text: c.original_text }))
    );

    const chunks = await getChunksForBook(book.id);
    for (let i = 0; i < chunks.length; i++) {
      await updateChunk(chunks[i].id, {
        processing_status: 'done',
        chapter_label: GUIDE_CHUNKS[i].chapter_label,
        summary_title: GUIDE_CHUNKS[i].summary_title,
        summary_text: GUIDE_CHUNKS[i].summary_text,
        key_quote: GUIDE_CHUNKS[i].key_quote,
        estimated_read_minutes: 3,
      });
    }
  } catch (err) {
    console.warn('Seed failed:', err);
  }
}
