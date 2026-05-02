import { parseChunkSummary } from '../lib/llm/interface';

const VALID_JSON = JSON.stringify({
  chapter_label: 'Chapter 1: Introduction',
  summary_title: 'The Core Idea',
  summary_text: 'This passage explores the main concept of the book in two clear sentences.',
  key_quote: 'The journey of a thousand miles begins with a single step.',
  estimated_read_minutes: 3,
});

describe('parseChunkSummary', () => {
  describe('happy path — valid JSON', () => {
    it('parses all fields correctly', () => {
      const result = parseChunkSummary(VALID_JSON);
      expect(result.chapter_label).toBe('Chapter 1: Introduction');
      expect(result.summary_title).toBe('The Core Idea');
      expect(result.summary_text).toContain('main concept');
      expect(result.key_quote).toContain('thousand miles');
      expect(result.estimated_read_minutes).toBe(3);
    });

    it('strips markdown code fences', () => {
      const fenced = '```json\n' + VALID_JSON + '\n```';
      const result = parseChunkSummary(fenced);
      expect(result.summary_title).toBe('The Core Idea');
    });

    it('strips code fences without language specifier', () => {
      const fenced = '```\n' + VALID_JSON + '\n```';
      const result = parseChunkSummary(fenced);
      expect(result.chapter_label).toBe('Chapter 1: Introduction');
    });

    it('enforces minimum estimated_read_minutes of 1', () => {
      const json = JSON.stringify({ ...JSON.parse(VALID_JSON), estimated_read_minutes: 0 });
      const result = parseChunkSummary(json);
      expect(result.estimated_read_minutes).toBe(1);
    });

    it('applies default for estimated_read_minutes when missing', () => {
      const { estimated_read_minutes, ...rest } = JSON.parse(VALID_JSON);
      const result = parseChunkSummary(JSON.stringify(rest));
      expect(result.estimated_read_minutes).toBe(4);
    });

    it('defaults chapter_label when missing', () => {
      const { chapter_label, ...rest } = JSON.parse(VALID_JSON);
      const result = parseChunkSummary(JSON.stringify(rest));
      expect(result.chapter_label).toBe('Key Insight');
    });

    it('defaults summary_title when missing', () => {
      const { summary_title, ...rest } = JSON.parse(VALID_JSON);
      const result = parseChunkSummary(JSON.stringify(rest));
      expect(result.summary_title).toBe('Summary');
    });

    it('defaults key_quote to empty string when missing', () => {
      const { key_quote, ...rest } = JSON.parse(VALID_JSON);
      const result = parseChunkSummary(JSON.stringify(rest));
      expect(result.key_quote).toBe('');
    });

    it('caps chapter_label at 40 characters', () => {
      const long = JSON.stringify({ ...JSON.parse(VALID_JSON), chapter_label: 'A'.repeat(100) });
      const result = parseChunkSummary(long);
      expect(result.chapter_label.length).toBeLessThanOrEqual(40);
    });

    it('caps summary_title at 60 characters', () => {
      const long = JSON.stringify({ ...JSON.parse(VALID_JSON), summary_title: 'B'.repeat(100) });
      const result = parseChunkSummary(long);
      expect(result.summary_title.length).toBeLessThanOrEqual(60);
    });

    it('caps summary_text at 240 characters', () => {
      const long = JSON.stringify({ ...JSON.parse(VALID_JSON), summary_text: 'C'.repeat(500) });
      const result = parseChunkSummary(long);
      expect(result.summary_text.length).toBeLessThanOrEqual(240);
    });

    it('caps key_quote at 120 characters', () => {
      const long = JSON.stringify({ ...JSON.parse(VALID_JSON), key_quote: 'D'.repeat(300) });
      const result = parseChunkSummary(long);
      expect(result.key_quote.length).toBeLessThanOrEqual(120);
    });

    it('trims whitespace from all string fields', () => {
      const padded = JSON.stringify({
        chapter_label: '  Chapter  ',
        summary_title: '  Title  ',
        summary_text: '  Body text.  ',
        key_quote: '  Quote.  ',
        estimated_read_minutes: 2,
      });
      const result = parseChunkSummary(padded);
      expect(result.chapter_label).toBe('Chapter');
      expect(result.summary_title).toBe('Title');
      expect(result.summary_text).toBe('Body text.');
      expect(result.key_quote).toBe('Quote.');
    });

    it('coerces numeric chapter_label to string', () => {
      const json = JSON.stringify({ ...JSON.parse(VALID_JSON), chapter_label: 1 });
      const result = parseChunkSummary(json);
      expect(typeof result.chapter_label).toBe('string');
    });
  });

  describe('fallback path — invalid JSON', () => {
    it('returns safe defaults for completely invalid input', () => {
      const result = parseChunkSummary('this is not json at all');
      expect(result.chapter_label).toBe('Key Insight');
      expect(result.summary_title).toBe('Summary');
      expect(result.estimated_read_minutes).toBe(4);
      expect(result.key_quote).toBe('');
    });

    it('uses raw text as summary_text fallback (capped at 240 chars)', () => {
      const raw = 'Plain text response from the LLM that is not JSON.';
      const result = parseChunkSummary(raw);
      expect(result.summary_text).toBe(raw);
      expect(result.summary_text.length).toBeLessThanOrEqual(240);
    });

    it('strips code fences from fallback text', () => {
      const raw = '```\nsome content\n```';
      const result = parseChunkSummary(raw);
      expect(result.summary_text).not.toContain('```');
    });

    it('returns empty summary_text for empty string input', () => {
      const result = parseChunkSummary('');
      expect(result.summary_text).toBe('');
    });

    it('handles truncated JSON gracefully', () => {
      const result = parseChunkSummary('{ "summary_title": "Partial');
      expect(result.chapter_label).toBe('Key Insight');
    });
  });
});
