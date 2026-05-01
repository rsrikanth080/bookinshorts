import React, { useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Dimensions, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { ReadingProgress } from './ReadingProgress';
import type { Chunk } from '../../lib/db/chunks';
import type { Book } from '../../lib/db/books';
import type { SpeechRate } from '../../lib/hooks/useSpeech';
import { SPEECH_RATES, SPEECH_RATE_LABELS } from '../../lib/hooks/useSpeech';

const { height: SCREEN_HEIGHT } = Dimensions.get('screen');

interface SummaryCardProps {
  chunk: Chunk;
  book: Book;
  totalChunks: number;
  isBookmarked: boolean;
  onBookmark: () => void;
  onShowFull: () => void;
  onRetry: () => Promise<void>;
  // Voice narration
  isCurrentCard: boolean;
  isSpeaking: boolean;
  onToggleSpeech: () => void;
  onSkipNext: () => void;
  speechRate: SpeechRate;
  onChangeRate: (rate: SpeechRate) => void;
  colors?: typeof Colors;
  headerHeight: number;
  navHeight: number;
}

export function SummaryCard({
  chunk,
  book,
  totalChunks,
  isBookmarked,
  onBookmark,
  onShowFull,
  onRetry,
  isCurrentCard,
  isSpeaking,
  onToggleSpeech,
  onSkipNext,
  speechRate,
  onChangeRate,
  colors = Colors,
  headerHeight,
  navHeight,
}: SummaryCardProps) {
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);

  const showCover = chunk.chunk_index === 0 && book.cover_image_path;
  const isQuoteCard = !showCover && chunk.key_quote;
  const bodyText = chunk.summary_text || (chunk.original_text?.trim() ? chunk.original_text.slice(0, 400) : null);
  const isMissingContent = !bodyText;

  const handleRetry = async () => {
    setRetrying(true);
    setRetryError(null);
    try {
      await onRetry();
    } catch (err: any) {
      setRetryError(err?.message ?? 'Retry failed. Check your AI settings.');
    } finally {
      setRetrying(false);
    }
  };

  const handleSpeedPress = () => {
    setShowSpeedPicker((v) => !v);
  };

  const handleSelectRate = (r: SpeechRate) => {
    onChangeRate(r);
    setShowSpeedPicker(false);
  };

  return (
    <View
      style={[
        styles.card,
        {
          height: SCREEN_HEIGHT,
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: navHeight + Spacing.lg,
        },
        { backgroundColor: chunk.chunk_index % 2 === 0 ? colors.surface : colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.inner}>

        {/* ── TOP CONTENT ── */}
        <View style={styles.topContent}>
          {showCover && (
            <View style={[styles.coverWrapper, { backgroundColor: colors.surfaceContainerLow }]}>
              <Image
                source={{ uri: `file://${book.cover_image_path}` }}
                style={styles.cover}
                resizeMode="cover"
              />
            </View>
          )}

          <ReadingProgress total={totalChunks} current={chunk.chunk_index + 1} colors={colors} />

          <Text style={[styles.pageNumber, { color: colors.onSurfaceVariant }]}>
            Page {chunk.chunk_index + 1} of {totalChunks}
          </Text>

          {chunk.chapter_label && (
            <Text style={[styles.chapterLabel, { color: colors.primary }]}>
              {chunk.chapter_label.toUpperCase()}
            </Text>
          )}

          <Text style={[styles.title, { color: colors.onSurface }]}>
            {chunk.summary_title || 'Key Insight'}
          </Text>

          {isMissingContent ? (
            <View style={[styles.emptyState, { backgroundColor: colors.surfaceContainerLowest, borderRadius: Radius.lg }]}>
              <MaterialIcons name="auto-fix-high" size={28} color={colors.onSurfaceVariant} style={{ marginBottom: Spacing.sm }} />
              <Text style={[styles.emptyStateText, { color: colors.onSurfaceVariant }]}>
                Summary not generated yet.{'\n'}Tap the retry icon to generate it now.
              </Text>
            </View>
          ) : (
            <Text style={[styles.body, { color: colors.onSurfaceVariant }]}>
              {bodyText}
            </Text>
          )}

          {isQuoteCard && !isMissingContent && (
            <View style={[styles.quoteBlock, { borderLeftColor: colors.primary, backgroundColor: colors.surfaceContainerLowest }]}>
              <Text style={[styles.quoteText, { color: colors.onSurfaceVariant }]}>
                "{chunk.key_quote}"
              </Text>
            </View>
          )}

          {retryError && (
            <View style={[styles.errorBubble, { backgroundColor: (colors as any).errorContainer ?? '#ffdad6', borderRadius: Radius.md }]}>
              <Text style={[styles.errorText, { color: (colors as any).onErrorContainer ?? '#410002' }]} numberOfLines={3}>
                {retryError}
              </Text>
            </View>
          )}
        </View>

        {/* ── SPACER ── */}
        <View style={{ flex: 1 }} />

        {/* ── SPEED PICKER POPOVER (shown above player bar) ── */}
        {showSpeedPicker && (
          <View style={[styles.speedPickerRow, { backgroundColor: colors.surfaceContainerLowest, borderRadius: Radius.xl }]}>
            <MaterialIcons name="speed" size={14} color={colors.onSurfaceVariant} />
            {SPEECH_RATES.map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => handleSelectRate(r)}
                style={[
                  styles.speedChip,
                  { backgroundColor: speechRate === r ? colors.primary : colors.surfaceContainerHigh },
                ]}
              >
                <Text style={[styles.speedChipText, { color: speechRate === r ? colors.onPrimary : colors.onSurfaceVariant }]}>
                  {SPEECH_RATE_LABELS[r]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── PLAYER BAR (always visible) ── */}
        <View style={[styles.playerBar, { backgroundColor: colors.surfaceContainerLowest, borderRadius: Radius.xl }]}>
          {/* Left cluster: restart + play/pause + skip */}
          <View style={styles.playbackCluster}>
            {/* Restart */}
            <TouchableOpacity
              onPress={() => {
                if (isSpeaking) { onToggleSpeech(); setTimeout(onToggleSpeech, 100); }
                else { onToggleSpeech(); }
              }}
              style={[styles.ctrlBtn, { backgroundColor: colors.surfaceContainerHigh }]}
              hitSlop={8}
            >
              <MaterialIcons name="replay" size={18} color={colors.onSurfaceVariant} />
            </TouchableOpacity>

            {/* Play / Pause */}
            <TouchableOpacity
              onPress={onToggleSpeech}
              style={[styles.playBtn, { backgroundColor: colors.primary }]}
              hitSlop={8}
            >
              <MaterialIcons
                name={isSpeaking ? 'pause' : 'play-arrow'}
                size={24}
                color={colors.onPrimary}
              />
            </TouchableOpacity>

            {/* Skip next */}
            <TouchableOpacity
              onPress={onSkipNext}
              style={[styles.ctrlBtn, { backgroundColor: colors.surfaceContainerHigh }]}
              hitSlop={8}
            >
              <MaterialIcons name="skip-next" size={18} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={[styles.barDivider, { backgroundColor: colors.surfaceContainerHigh }]} />

          {/* Right cluster: speed + retry + read full */}
          <View style={styles.actionCluster}>
            {/* Speed chip */}
            <TouchableOpacity
              onPress={handleSpeedPress}
              style={[
                styles.speedPill,
                { backgroundColor: showSpeedPicker ? colors.primary : colors.surfaceContainerHigh },
              ]}
              hitSlop={6}
            >
              <MaterialIcons name="speed" size={13} color={showSpeedPicker ? colors.onPrimary : colors.onSurfaceVariant} />
              <Text style={[styles.speedPillText, { color: showSpeedPicker ? colors.onPrimary : colors.onSurfaceVariant }]}>
                {SPEECH_RATE_LABELS[speechRate]}
              </Text>
            </TouchableOpacity>

            {/* Retry */}
            <TouchableOpacity
              onPress={handleRetry}
              disabled={retrying}
              style={[styles.iconActionBtn, { opacity: retrying ? 0.5 : 1 }]}
              hitSlop={8}
            >
              {retrying ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <MaterialIcons name="refresh" size={20} color={isMissingContent ? colors.primary : colors.onSurfaceVariant} />
              )}
            </TouchableOpacity>

            {/* Read full passage */}
            <TouchableOpacity
              onPress={onShowFull}
              style={[styles.readFullBtn, { backgroundColor: colors.secondaryContainer }]}
              hitSlop={4}
            >
              <Text style={[styles.readFullText, { color: colors.primary }]}>Full text</Text>
              <MaterialIcons name="open-in-new" size={13} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%' },
  inner: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    flexDirection: 'column',
  },
  topContent: {},
  coverWrapper: {
    width: '100%',
    height: 220,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.xl,
  },
  cover: { width: '100%', height: '100%' },
  pageNumber: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 6,
    marginBottom: Spacing.lg,
  },
  chapterLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 28,
    lineHeight: 36,
    marginBottom: Spacing.lg,
  },
  body: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 26,
    marginBottom: Spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  emptyStateText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  quoteBlock: {
    borderLeftWidth: 4,
    paddingLeft: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
    borderRadius: Radius.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  quoteText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  errorBubble: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  // ── Speed picker ──
  speedPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginBottom: 6,
  },
  speedChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  speedChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  // ── Player bar ──
  playerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  playbackCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ctrlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barDivider: {
    width: 1,
    height: 28,
    borderRadius: 1,
  },
  actionCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  speedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  speedPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  iconActionBtn: {
    padding: 8,
  },
  readFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  readFullText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
});
