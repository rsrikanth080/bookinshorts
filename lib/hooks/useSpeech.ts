import { useState, useCallback, useRef } from 'react';
import * as Speech from 'expo-speech';

export type SpeechRate = 0.75 | 1 | 1.5 | 2;
export const SPEECH_RATES: SpeechRate[] = [0.75, 1, 1.5, 2];
export const SPEECH_RATE_LABELS: Record<SpeechRate, string> = {
  0.75: '0.75×',
  1: '1×',
  1.5: '1.5×',
  2: '2×',
};

export function useSpeech() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState<SpeechRate>(1);
  // Store the last spoken text so we can restart with a new rate mid-play
  const lastTextRef = useRef<string>('');

  const stop = useCallback(() => {
    Speech.stop();
    setIsPlaying(false);
  }, []);

  const speak = useCallback((text: string, speechRate: SpeechRate) => {
    lastTextRef.current = text;
    Speech.stop();
    setIsPlaying(true);
    Speech.speak(text, {
      rate: speechRate,
      onDone: () => setIsPlaying(false),
      onStopped: () => setIsPlaying(false),
      onError: () => setIsPlaying(false),
    });
  }, []);

  /** Play/pause toggle. On Android pause = stop (Speech.pause not available). */
  const toggle = useCallback((text: string) => {
    if (isPlaying) {
      stop();
    } else {
      speak(text, rate);
    }
  }, [isPlaying, stop, speak, rate]);

  /** Change playback rate; restarts immediately if currently playing. */
  const changeRate = useCallback((newRate: SpeechRate) => {
    setRate(newRate);
    if (isPlaying && lastTextRef.current) {
      speak(lastTextRef.current, newRate);
    }
  }, [isPlaying, speak]);

  return { isPlaying, rate, speak, stop, toggle, changeRate };
}

/** Build the text to narrate for a card (Option A: chapter → title → summary/original). */
export function buildNarration(
  chapterLabel: string | null,
  summaryTitle: string | null,
  summaryText: string | null,
  originalText?: string | null,
): string {
  const parts: string[] = [];
  // Skip generic LLM fallback values
  if (chapterLabel && chapterLabel !== 'KEY INSIGHT') parts.push(chapterLabel);
  if (summaryTitle && summaryTitle !== 'Summary') parts.push(summaryTitle);
  // Use summary_text if available, else fall back to first 600 chars of original text
  const body = summaryText?.trim() || (originalText?.trim() ? originalText.slice(0, 600) : null);
  if (body) parts.push(body);
  return parts.join('. ') || 'No summary available for this page yet.';
}
