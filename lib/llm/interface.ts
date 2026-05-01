export interface ChunkSummary {
  chapter_label: string;
  summary_title: string;
  summary_text: string;
  key_quote: string;
  estimated_read_minutes: number;
}

export interface LLMConfig {
  provider: string;
  apiKey?: string;
  model: string;
  ollamaBaseUrl?: string;
}

export interface LLMProvider {
  summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary>;
  testConnection(config: LLMConfig): Promise<boolean>;
}

export const SUMMARIZE_SYSTEM_PROMPT = `You are an expert book summarizer. Given a passage from a book or document, extract the key insights and produce a concise, engaging summary card.

Respond ONLY with a valid JSON object in this exact format:
{
  "chapter_label": "Chapter N: Title or Section Name (infer from context, max 40 chars)",
  "summary_title": "A compelling headline for this insight (max 60 chars)",
  "summary_text": "2-3 sentences capturing the core idea in an engaging, digestible way (max 200 chars)",
  "key_quote": "The single most memorable sentence or phrase from this passage (max 120 chars)",
  "estimated_read_minutes": 4
}

Rules:
- Be concise and editorial
- summary_text must be accessible to a general audience
- key_quote must be a direct quote or very close paraphrase from the text
- estimated_read_minutes is the original reading time (calculate: word count / 200 wpm)
- Return ONLY the JSON, no markdown, no explanation`;

export function parseChunkSummary(raw: string): ChunkSummary {
  // Strip markdown code fences if present
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return {
      chapter_label: parsed.chapter_label ?? 'Key Insight',
      summary_title: parsed.summary_title ?? 'Summary',
      summary_text: parsed.summary_text ?? '',
      key_quote: parsed.key_quote ?? '',
      estimated_read_minutes: Number(parsed.estimated_read_minutes) || 4,
    };
  } catch {
    // Fallback: extract what we can
    return {
      chapter_label: 'Key Insight',
      summary_title: 'Summary',
      summary_text: raw.slice(0, 200),
      key_quote: '',
      estimated_read_minutes: 4,
    };
  }
}
