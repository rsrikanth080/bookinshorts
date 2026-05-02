import { CHUNK_MIN_WORDS, CHUNK_MAX_WORDS } from '../../constants';

export interface RawChunk {
  original_text: string;
  page_range_start?: number;
  page_range_end?: number;
}

// Chapter/section heading patterns
const HEADING_PATTERNS = [
  /^chapter\s+\d+/i,
  /^chapter\s+[ivxlcdm]+/i,
  /^part\s+\d+/i,
  /^part\s+[ivxlcdm]+/i,
  /^section\s+\d+/i,
  /^\d+\.\s+[A-Z]/,
  /^[IVX]+\.\s+[A-Z]/,
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length === 0 || trimmed.length > 100) return false;
  // All-caps short line
  if (trimmed === trimmed.toUpperCase() && trimmed.length < 60 && /[A-Z]/.test(trimmed)) return true;
  return HEADING_PATTERNS.some((p) => p.test(trimmed));
}

export function chunkText(fullText: string): RawChunk[] {
  if (!fullText?.trim()) return [];
  // Split into paragraphs
  const paragraphs = fullText
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20);

  const chunks: RawChunk[] = [];
  let currentWords = 0;
  let currentParagraphs: string[] = [];

  const flushChunk = () => {
    if (currentParagraphs.length > 0) {
      chunks.push({ original_text: currentParagraphs.join('\n\n') });
      currentParagraphs = [];
      currentWords = 0;
    }
  };

  for (const para of paragraphs) {
    const words = countWords(para);

    // Heading detection: start a new chunk at headings if current chunk has content
    if (isHeading(para) && currentWords >= CHUNK_MIN_WORDS) {
      flushChunk();
      currentParagraphs.push(para);
      currentWords = words;
      continue;
    }

    // If adding this paragraph would exceed max, flush first
    if (currentWords + words > CHUNK_MAX_WORDS && currentWords >= CHUNK_MIN_WORDS) {
      flushChunk();
    }

    currentParagraphs.push(para);
    currentWords += words;
  }

  flushChunk();

  // Merge tiny orphan chunks into previous
  const merged: RawChunk[] = [];
  for (const chunk of chunks) {
    if (merged.length > 0 && countWords(chunk.original_text) < 100) {
      merged[merged.length - 1].original_text += '\n\n' + chunk.original_text;
    } else {
      merged.push(chunk);
    }
  }

  return merged.length > 0 ? merged : [{ original_text: fullText }];
}

export function detectScannedPdf(extractedText: string, pageCount: number): boolean {
  if (pageCount <= 0) return false; // can't determine without page count
  const words = countWords(extractedText);
  const wordsPerPage = words / pageCount;
  // Scanned PDFs typically yield < 5 words per page
  return wordsPerPage < 5;
}
