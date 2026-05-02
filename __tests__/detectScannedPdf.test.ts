import { detectScannedPdf } from '../lib/processing/chunker';

describe('detectScannedPdf', () => {
  it('returns false when pageCount is 0', () => {
    expect(detectScannedPdf('some text', 0)).toBe(false);
  });

  it('returns false when pageCount is negative', () => {
    expect(detectScannedPdf('some text', -1)).toBe(false);
  });

  it('returns true when words-per-page is below 5', () => {
    // 4 words across 2 pages = 2 words/page < 5 → scanned
    expect(detectScannedPdf('one two three four', 2)).toBe(true);
  });

  it('returns false when words-per-page is 5 or above', () => {
    // 10 words on 2 pages = 5 words/page — not scanned
    const text = 'one two three four five six seven eight nine ten';
    expect(detectScannedPdf(text, 2)).toBe(false);
  });

  it('returns true for empty text with a positive page count', () => {
    // 0 words / 5 pages = 0 words/page < 5 → treat as scanned
    expect(detectScannedPdf('', 5)).toBe(true);
  });

  it('returns false for text-rich document', () => {
    // 300 words on 1 page — clearly not scanned
    const text = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ');
    expect(detectScannedPdf(text, 1)).toBe(false);
  });

  it('returns true for a single page with 4 words', () => {
    expect(detectScannedPdf('alpha beta gamma delta', 1)).toBe(true);
  });

  it('returns false for exactly 5 words per page', () => {
    // 5 words per page is the boundary — < 5 is scanned, 5 is not
    const text = 'a b c d e f g h i j'; // 10 words, 2 pages → 5 words/page
    expect(detectScannedPdf(text, 2)).toBe(false);
  });

  it('handles whitespace-only text', () => {
    expect(detectScannedPdf('   \n\t  ', 3)).toBe(true);
  });
});
