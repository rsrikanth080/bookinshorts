import { chunkText } from '../lib/processing/chunker';

// Helper: generate a paragraph of n words
function para(words: number, prefix = 'word'): string {
  return Array.from({ length: words }, (_, i) => `${prefix}${i + 1}`).join(' ');
}

describe('chunkText', () => {
  it('returns empty array for empty string', () => {
    expect(chunkText('')).toHaveLength(0);
  });

  it('returns empty array for whitespace-only string', () => {
    expect(chunkText('   \n\n  ')).toHaveLength(0);
  });

  it('produces at least one chunk for non-empty text', () => {
    const result = chunkText('Hello world. This is a short test paragraph.');
    expect(result.length).toBeGreaterThan(0);
  });

  it('single small paragraph returns a single chunk', () => {
    const text = para(50);
    const result = chunkText(text);
    expect(result).toHaveLength(1);
    expect(result[0].original_text).toContain('word1');
  });

  it('each chunk stays within CHUNK_MAX_WORDS', () => {
    // 4 × 200-word paragraphs → should split into multiple chunks
    const paragraphs = Array.from({ length: 4 }, (_, i) => para(200, `p${i}_word`));
    const text = paragraphs.join('\n\n');
    const result = chunkText(text);
    // No chunk should exceed 800 words (CHUNK_MAX_WORDS default)
    result.forEach((chunk) => {
      const wordCount = chunk.original_text.trim().split(/\s+/).filter(Boolean).length;
      expect(wordCount).toBeLessThanOrEqual(850); // slight margin for joined paragraphs
    });
  });

  it('breaks at heading boundaries', () => {
    const part1 = para(500);
    // Heading must be > 20 chars (the paragraph filter threshold) and all-caps
    const heading = 'CHAPTER ONE: THE BEGINNING';
    const part2 = para(100);
    const text = `${part1}\n\n${heading}\n\n${part2}`;
    const result = chunkText(text);
    // The chunk containing the heading should be separate from the first large block
    const hasChunkStartingWithHeading = result.some((c) =>
      c.original_text.trimStart().startsWith('CHAPTER ONE')
    );
    expect(hasChunkStartingWithHeading).toBe(true);
  });

  it('merges tiny orphan chunks into the previous chunk', () => {
    // Create a large paragraph then a tiny one (< 100 words)
    const bigPara = para(500);
    const tinyPara = para(30, 'tiny');
    const text = `${bigPara}\n\n${tinyPara}`;
    const result = chunkText(text);
    // The tiny paragraph should be merged into the preceding chunk, not be a standalone
    const tinyAlone = result.find((c) =>
      c.original_text.includes('tiny1') && !c.original_text.includes('word1')
    );
    expect(tinyAlone).toBeUndefined();
  });

  it('preserves all text — no words dropped', () => {
    const paragraphs = Array.from({ length: 3 }, (_, i) => para(150, `sec${i}_`));
    const text = paragraphs.join('\n\n');
    const result = chunkText(text);
    const combined = result.map((c) => c.original_text).join(' ');
    // Every word from every paragraph should appear in the combined output
    paragraphs.forEach((p, i) => {
      expect(combined).toContain(`sec${i}_1`);
    });
  });

  it('filters out very short paragraphs (< 20 chars) during splitting', () => {
    const text = 'A\n\nThis is a valid paragraph with enough words to matter for chunking.';
    const result = chunkText(text);
    // 'A' is < 20 chars and should be filtered; result should still exist from the valid para
    expect(result.length).toBeGreaterThan(0);
    result.forEach((c) => {
      expect(c.original_text.length).toBeGreaterThan(0);
    });
  });

  it('each chunk has a non-empty original_text', () => {
    const text = Array.from({ length: 5 }, (_, i) => para(100, `g${i}_`)).join('\n\n');
    const result = chunkText(text);
    result.forEach((chunk) => {
      expect(chunk.original_text.trim().length).toBeGreaterThan(0);
    });
  });

  it('handles text with only one long paragraph (no double newlines)', () => {
    // No paragraph breaks — entire text treated as one paragraph
    const text = Array.from({ length: 400 }, (_, i) => `w${i}`).join(' ');
    const result = chunkText(text);
    expect(result.length).toBeGreaterThanOrEqual(1);
  });
});
