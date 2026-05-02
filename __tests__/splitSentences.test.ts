import { splitSentences } from '../lib/hooks/useSpeech';

describe('splitSentences', () => {
  it('splits on period-space boundaries', () => {
    const result = splitSentences('Hello world. This is a test. Another sentence.');
    expect(result).toEqual(['Hello world.', 'This is a test.', 'Another sentence.']);
  });

  it('splits on exclamation marks', () => {
    const result = splitSentences('Watch out! That is amazing! OK.');
    expect(result).toEqual(['Watch out!', 'That is amazing!', 'OK.']);
  });

  it('splits on question marks', () => {
    const result = splitSentences('How are you? I am fine. Are you sure?');
    expect(result).toEqual(['How are you?', 'I am fine.', 'Are you sure?']);
  });

  it('splits on newlines (paragraph breaks)', () => {
    const result = splitSentences('First paragraph\nSecond paragraph\nThird paragraph');
    expect(result).toEqual(['First paragraph', 'Second paragraph', 'Third paragraph']);
  });

  it('collapses multiple consecutive newlines', () => {
    const result = splitSentences('Line one\n\n\nLine two');
    expect(result).toEqual(['Line one', 'Line two']);
  });

  it('breaks unpunctuated text into 40-word chunks', () => {
    // 80 words with no punctuation → should produce exactly 2 chunks of 40 words each
    const words = Array.from({ length: 80 }, (_, i) => `word${i}`);
    const text = words.join(' ');
    const result = splitSentences(text);
    expect(result).toHaveLength(2);
    result.forEach((chunk) => {
      const chunkWords = chunk.split(' ');
      expect(chunkWords.length).toBeLessThanOrEqual(40);
    });
  });

  it('does not create empty chunks', () => {
    const result = splitSentences('  \n  \n  ');
    expect(result).toHaveLength(0);
  });

  it('handles a single sentence with no trailing punctuation', () => {
    const result = splitSentences('Just one thing');
    expect(result).toEqual(['Just one thing']);
  });

  it('trims whitespace from each chunk', () => {
    const result = splitSentences('  Hello world.   Bye.  ');
    result.forEach((chunk) => {
      expect(chunk).toBe(chunk.trim());
    });
  });

  it('handles empty string', () => {
    expect(splitSentences('')).toHaveLength(0);
  });

  it('handles a 40-word sentence — should stay as one chunk', () => {
    const words = Array.from({ length: 40 }, (_, i) => `word${i}`);
    const text = words.join(' ') + '.';
    const result = splitSentences(text);
    // The 40-word sentence ends with a period — it's one chunk
    expect(result).toHaveLength(1);
  });

  it('splits a 41-word sentence into two chunks', () => {
    const words = Array.from({ length: 41 }, (_, i) => `word${i}`);
    const text = words.join(' ');
    const result = splitSentences(text);
    expect(result).toHaveLength(2);
    expect(result[0].split(' ')).toHaveLength(40);
    expect(result[1].split(' ')).toHaveLength(1);
  });

  it('handles mixed punctuation and newlines', () => {
    const text = 'First sentence. Second sentence\nThird paragraph.';
    const result = splitSentences(text);
    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result.every((s) => s.length > 0)).toBe(true);
  });
});
