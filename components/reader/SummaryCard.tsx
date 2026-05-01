import React, { useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Dimensions, ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { ReadingProgress } from './ReadingProgress';
import type { Chunk } from '../../lib/db/chunks';
import type { Book } from '../../lib/db/books';

const { height: SCREEN_HEIGHT } = Dimensions.get('screen');

interface SummaryCardProps {
  chunk: Chunk;
  book: Book;
  totalChunks: number;
  isBookmarked: boolean;
  onBookmark: () => void;
  onShowFull: () => void;
  onRetry: () => Promise<void>;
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
  colors = Colors,
  headerHeight,
  navHeight,
}: SummaryCardProps) {
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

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

        {/* ── TOP: scrollable content area ── */}
        <View style={styles.topContent}>

          {/* Book cover on first card */}
          {showCover && (
            <View style={[styles.coverWrapper, { backgroundColor: colors.surfaceContainerLow }]}>
              <Image
                source={{ uri: `file://${book.cover_image_path}` }}
                style={styles.cover}
                resizeMode="cover"
              />
            </View>
          )}

          {/* Progress segments */}
          <ReadingProgress
            total={totalChunks}
            current={chunk.chunk_index + 1}
            colors={colors}
          />

          {/* Page number indicator */}
          <Text style={[styles.pageNumber, { color: colors.onSurfaceVariant }]}>
            Page {chunk.chunk_index + 1} of {totalChunks}
          </Text>

          {/* Chapter label */}
          {chunk.chapter_label && (
            <Text style={[styles.chapterLabel, { color: colors.primary }]}>
              {chunk.chapter_label.toUpperCase()}
            </Text>
          )}

          {/* Title */}
          <Text style={[styles.title, { color: colors.onSurface }]}>
            {chunk.summary_title || 'Key Insight'}
          </Text>

          {/* Summary text OR empty-state */}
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

          {/* Quote block */}
          {isQuoteCard && !isMissingContent && (
            <View style={[styles.quoteBlock, { borderLeftColor: colors.primary, backgroundColor: colors.surfaceContainerLowest }]}>
              <Text style={[styles.quoteText, { color: colors.onSurfaceVariant }]}>
                "{chunk.key_quote}"
              </Text>
            </View>
          )}

          {/* Retry error bubble */}
          {retryError && (
            <View style={[styles.errorBubble, { backgroundColor: (colors as any).errorContainer ?? '#ffdad6', borderRadius: Radius.md }]}>
              <Text style={[styles.errorText, { color: (colors as any).onErrorContainer ?? '#410002' }]} numberOfLines={3}>
                {retryError}
              </Text>
            </View>
          )}
        </View>

        {/* ── SPACER — pushes bottom row to the bottom ── */}
        <View style={{ flex: 1 }} />

        {/* ── BOTTOM ROW: author + actions ── */}
        <View style={styles.bottomRow}>
          <View style={styles.authorBlock}>
            <View style={[styles.avatar, { backgroundColor: colors.secondaryContainer }]}>
              <MaterialIcons name="person" size={18} color={colors.onSecondaryContainer} />
            </View>
            <View>
              <Text style={[styles.authorName, { color: colors.onSurface }]} numberOfLines={1}>
                {book.author || 'Unknown Author'}
              </Text>
              <Text style={[styles.readTime, { color: colors.onSurfaceVariant }]}>
                {chunk.estimated_read_minutes ?? 4} min read
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            {/* Retry — icon only, highlighted if content is missing */}
            <TouchableOpacity
              onPress={handleRetry}
              disabled={retrying}
              style={[
                styles.iconBtn,
                isMissingContent && { backgroundColor: colors.primary, borderRadius: 20 },
                { opacity: retrying ? 0.5 : 1 },
              ]}
              hitSlop={8}
            >
              {retrying ? (
                <ActivityIndicator size="small" color={isMissingContent ? colors.onPrimary : colors.primary} />
              ) : (
                <MaterialIcons
                  name="refresh"
                  size={22}
                  color={isMissingContent ? colors.onPrimary : colors.onSurfaceVariant}
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={onShowFull} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="open-in-new" size={22} color={colors.onSurfaceVariant} />
            </TouchableOpacity>

            <TouchableOpacity onPress={onBookmark} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons
                name={isBookmarked ? 'bookmark' : 'bookmark-border'}
                size={24}
                color={isBookmarked ? colors.primary : colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  inner: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    flexDirection: 'column',
  },
  topContent: {
    // content stacks naturally from the top
  },
  coverWrapper: {
    width: '100%',
    height: 220,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.xl,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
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
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  authorBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  readTime: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    padding: 8,
  },
});
