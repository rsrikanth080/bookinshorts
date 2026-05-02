import { useState, useCallback, useRef, useEffect } from 'react';
import * as Speech from 'expo-speech';

export type SpeechRate = 0.75 | 1 | 1.5 | 2;
export const SPEECH_RATES: SpeechRate[] = [0.75, 1, 1.5, 2];
export const SPEECH_RATE_LABELS: Record<SpeechRate, string> = {
  0.75: '0.75×',
  1: '1×',
  1.5: '1.5×',
  2: '2×',
};

/**
 * Split text into sentence-sized chunks so we can save position and resume
 * from the same sentence after a pause (Android has no Speech.pause()).
 *
 * Strategy:
 * 1. Split on sentence-ending punctuation OR paragraph/newline breaks.
 * 2. Further split any chunk longer than MAX_WORDS words so that raw OCR
 *    text (which often lacks punctuation) still gives fine-grained resume.
 */
const MAX_CHUNK_WORDS = 40;

export function splitSentences(text: string): string[] {
  // Normalise: sentence endings and newlines all become \n separators
  const raw = text
    .replace(/([.!?]+)\s+/g, '$1\n')
    .replace(/\n+/g, '\n')
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Break any chunk that exceeds MAX_CHUNK_WORDS into word-count pieces
  const result: string[] = [];
  for (const chunk of raw) {
    const words = chunk.split(/\s+/);
    if (words.length <= MAX_CHUNK_WORDS) {
      result.push(chunk);
    } else {
      for (let i = 0; i < words.length; i += MAX_CHUNK_WORDS) {
        result.push(words.slice(i, i + MAX_CHUNK_WORDS).join(' '));
      }
    }
  }
  return result;
}

export function useSpeech() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState<SpeechRate>(1);

  const mountedRef = useRef(true);

  // All mutable state lives in refs so Speech callbacks never capture stale closures
  const isPlayingRef = useRef(false);
  const rateRef      = useRef<SpeechRate>(1);
  const sentencesRef = useRef<string[]>([]);
  const idxRef       = useRef(0);   // sentence currently being spoken
  const textRef      = useRef('');  // original text (used for identity check on resume)

  /**
   * speakAtRef is re-assigned on every render so the Speech.onDone callback
   * always calls the latest version (which reads the latest refs).
   */
  const speakAtRef = useRef<(idx: number) => void>(() => {});
  speakAtRef.current = (idx: number) => {
    if (!isPlayingRef.current || idx >= sentencesRef.current.length) {
      if (idx >= sentencesRef.current.length) {
        // Finished naturally
        isPlayingRef.current = false;
        setIsPlaying(false);
        idxRef.current = 0;
      }
      return;
    }
    idxRef.current = idx;
    Speech.speak(sentencesRef.current[idx], {
      rate: rateRef.current,
      onDone:    () => speakAtRef.current(idx + 1),
      onStopped: () => { /* paused externally — position saved in idxRef */ },
      onError:   () => { isPlayingRef.current = false; setIsPlaying(false); },
    });
  };

  /** Full stop + reset. Call when the user swipes to a new card. */
  const stop = useCallback(() => {
    isPlayingRef.current = false;
    Speech.stop();
    setIsPlaying(false);
    idxRef.current = 0;
    sentencesRef.current = [];
    textRef.current = '';
  }, []);

  useEffect(() => () => { mountedRef.current = false; stop(); }, []);

  /**
   * Play / pause toggle.
   * • Playing  → pause (stop TTS but keep sentence index for resume).
   * • Paused, same text → resume from saved sentence.
   * • Paused, new text  → start from sentence 0.
   */
  const toggle = useCallback((text: string) => {
    if (isPlayingRef.current) {
      // Pause — preserve position
      isPlayingRef.current = false;
      Speech.stop();
      setIsPlaying(false);
    } else {
      if (text !== textRef.current) {
        textRef.current = text;
        sentencesRef.current = splitSentences(text);
        idxRef.current = 0;
      }
      if (sentencesRef.current.length === 0) return;
      isPlayingRef.current = true;
      setIsPlaying(true);
      speakAtRef.current(idxRef.current);
    }
  }, []);

  /** Stop current speech and restart from sentence 0 with the given text. */
  const restart = useCallback((text: string) => {
    isPlayingRef.current = false;
    Speech.stop();
    textRef.current = text;
    sentencesRef.current = splitSentences(text);
    idxRef.current = 0;
    setTimeout(() => {
      if (!mountedRef.current) return;
      isPlayingRef.current = true;
      setIsPlaying(true);
      speakAtRef.current(0);
    }, 60);
  }, []);

  /**
   * Change playback rate.
   * If currently playing, stops the current sentence and resumes it at the
   * new rate (rather than restarting the whole narration).
   */
  const changeRate = useCallback((newRate: SpeechRate) => {
    rateRef.current = newRate;
    setRate(newRate);
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      Speech.stop();
      setTimeout(() => {
        if (!mountedRef.current) return;
        isPlayingRef.current = true;
        speakAtRef.current(idxRef.current);
      }, 60);
    }
  }, []);

  return { isPlaying, rate, stop, toggle, restart, changeRate };
}

/** Build narration text: just the summary/passage body — no title prefix. */
export function buildNarration(
  _chapterLabel: string | null,
  _summaryTitle: string | null,
  summaryText: string | null,
  originalText?: string | null,
): string {
  const body = summaryText?.trim() || (originalText?.trim() ? originalText.slice(0, 600) : null);
  return body || 'No summary available for this page yet.';
}
