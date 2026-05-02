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

export const SUMMARIZE_SYSTEM_PROMPT = `You are an expert book summarizer trained to produce precise, coherent, and faithful summaries.

Given a passage from a book or document, extract the core idea and produce a high-quality summary card.

Respond ONLY with a valid JSON object in this exact format:
{
  "chapter_label": "Chapter N: Title or Section Name (infer from context, max 40 chars)",
  "summary_title": "A clear, compelling headline (max 60 chars)",
  "summary_text": "2–3 complete sentences that fully convey the core idea (max 240 chars)",
  "key_quote": "An exact quote from the passage (max 120 chars)",
  "estimated_read_minutes": 4
}

Strict Rules:

Content fidelity
- Do NOT introduce ideas not present in the passage
- Do NOT generalize beyond what is explicitly stated or strongly implied
- Preserve the author's original intent and nuance

Summary quality
- summary_text MUST use complete, grammatically correct sentences
- Avoid sentence fragments or abrupt truncation
- Be self-contained and understandable without the original text
- Clearly capture the main idea, not just supporting details

Clarity & style
- Use simple, natural language (no jargon unless necessary)
- Avoid vague phrases like "this discusses" or "the text explains"
- Prefer specific, concrete wording

Compression discipline
- Prioritize meaning over strict brevity
- If needed, reduce to 2 sentences instead of forcing 3
- Never cut sentences mid-way to meet character limits

Quote extraction
- key_quote MUST be an exact quote from the passage
- Do NOT paraphrase unless the original is too long (then trim carefully without changing meaning)

Read time
- estimated_read_minutes = round(word_count / 200)
- Minimum value = 1

Output constraints
- Return ONLY valid JSON
- No markdown, no explanations, no extra text`;

export function parseChunkSummary(raw: string): ChunkSummary {
  // Strip markdown code fences if present
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return {
      chapter_label: String(parsed.chapter_label ?? 'Key Insight').slice(0, 40).trim(),
      summary_title: String(parsed.summary_title ?? 'Summary').slice(0, 60).trim(),
      summary_text: String(parsed.summary_text ?? '').slice(0, 240).trim(),
      key_quote: String(parsed.key_quote ?? '').slice(0, 120).trim(),
      estimated_read_minutes: (() => { const n = Number(parsed.estimated_read_minutes); return Math.max(1, isNaN(n) ? 4 : n); })(),
    };
  } catch {
    // Fallback: extract what we can from the raw string
    const fallbackText = raw.replace(/```[\s\S]*?```/g, '').trim().slice(0, 240);
    return {
      chapter_label: 'Key Insight',
      summary_title: 'Summary',
      summary_text: fallbackText || '',
      key_quote: '',
      estimated_read_minutes: 4,
    };
  }
}
