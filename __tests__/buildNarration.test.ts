import { buildNarration } from '../lib/hooks/useSpeech';

describe('buildNarration', () => {
  it('returns summary_text when available', () => {
    const result = buildNarration('Chapter 1', 'Title', 'This is the summary.', 'Original text here.');
    expect(result).toBe('This is the summary.');
  });

  it('falls back to original_text (first 600 chars) when summary_text is null', () => {
    const original = 'This is the original passage.';
    const result = buildNarration('Chapter 1', 'Title', null, original);
    expect(result).toBe(original);
  });

  it('falls back to original_text when summary_text is empty string', () => {
    const result = buildNarration(null, null, '', 'Some original text.');
    expect(result).toBe('Some original text.');
  });

  it('falls back to original_text when summary_text is whitespace only', () => {
    const result = buildNarration(null, null, '   ', 'Some original text.');
    expect(result).toBe('Some original text.');
  });

  it('caps original_text fallback at 600 chars', () => {
    const longText = 'a'.repeat(1000);
    const result = buildNarration(null, null, null, longText);
    expect(result).toBe('a'.repeat(600));
  });

  it('returns fallback message when both texts are null', () => {
    const result = buildNarration('Chapter', 'Title', null, null);
    expect(result).toBe('No summary available for this page yet.');
  });

  it('returns fallback message when both texts are empty', () => {
    const result = buildNarration(null, null, '', '');
    expect(result).toBe('No summary available for this page yet.');
  });

  it('returns fallback message when original_text is whitespace only', () => {
    const result = buildNarration(null, null, null, '   ');
    expect(result).toBe('No summary available for this page yet.');
  });

  it('does NOT include chapter label or title in output', () => {
    const result = buildNarration('CHAPTER 1', 'My Great Title', 'Body text here.');
    expect(result).not.toContain('CHAPTER 1');
    expect(result).not.toContain('My Great Title');
    expect(result).toBe('Body text here.');
  });

  it('ignores generic KEY INSIGHT chapter label', () => {
    // Should not matter since we ignore chapter/title entirely
    const result = buildNarration('KEY INSIGHT', 'Summary', 'Actual summary content.');
    expect(result).toBe('Actual summary content.');
  });

  it('trims summary_text whitespace', () => {
    const result = buildNarration(null, null, '  Trimmed text.  ');
    expect(result).toBe('Trimmed text.');
  });

  it('handles all null/undefined arguments', () => {
    const result = buildNarration(null, null, null, null);
    expect(result).toBe('No summary available for this page yet.');
  });
});
