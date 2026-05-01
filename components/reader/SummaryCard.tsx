import React from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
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
  colors = Colors,
  headerHeight,
  navHeight,
}: SummaryCardProps) {
  const showCover = chunk.chunk_index === 0 && book.cover_image_path;
  const isQuoteCard = !showCover && chunk.key_quote;

  return (
    <View
      style={[
        styles.card,
        { height: SCREEN_HEIGHT, paddingTop: headerHeight + Spacing.lg, paddingBottom: navHeight + Spacing.lg },
        { backgroundColor: chunk.chunk_index % 2 === 0 ? colors.surface : colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.inner}>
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

        {/* Chapter label */}
        {chunk.chapter_label && (
          <Text style={[styles.chapterLabel, { color: colors.primary }]}>
            {chunk.chapter_label.toUpperCase()}
          </Text>
        )}

        {/* Title */}
        <Text style={[styles.title, { color: colors.onSurface }]}>
          {chunk.summary_title ?? 'Key Insight'}
        </Text>

        {/* Summary text */}
        <Text style={[styles.body, { color: colors.onSurfaceVariant }]}>
          {chunk.summary_text ?? chunk.original_text.slice(0, 300)}
        </Text>

        {/* Quote card block */}
        {isQuoteCard && (
          <View style={[styles.quoteBlock, { borderLeftColor: colors.primary, backgroundColor: colors.surfaceContainerLowest }]}>
            <Text style={[styles.quoteText, { color: colors.onSurfaceVariant }]}>
              "{chunk.key_quote}"
            </Text>
          </View>
        )}

        {/* Bottom row: author + actions */}
        <View style={styles.bottomRow}>
          <View style={styles.authorBlock}>
            <View style={[styles.avatar, { backgroundColor: colors.secondaryContainer }]}>
              <MaterialIcons name="person" size={18} color={colors.onSecondaryContainer} />
            </View>
            <View>
              <Text style={[styles.authorName, { color: colors.onSurface }]} numberOfLines={1}>
                {book.author}
              </Text>
              <Text style={[styles.readTime, { color: colors.onSurfaceVariant }]}>
                {chunk.estimated_read_minutes ?? 4} min read
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity onPress={onShowFull} style={styles.actionBtn} hitSlop={8}>
              <MaterialIcons name="open-in-new" size={20} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onBookmark} style={styles.actionBtn} hitSlop={8}>
              <MaterialIcons
                name={isBookmarked ? 'bookmark' : 'bookmark-border'}
                size={22}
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
    justifyContent: 'center',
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
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xl,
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
    gap: Spacing.md,
  },
  actionBtn: {
    padding: 6,
  },
});
