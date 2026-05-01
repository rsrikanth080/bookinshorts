import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Shadow, Spacing } from '../../constants/theme';
import type { Book } from '../../lib/db/books';

interface BookCardProps {
  book: Book;
  onPress: () => void;
  colors?: typeof Colors;
}

const PLACEHOLDER_COLORS = [
  ['#004d64', '#006684'],
  ['#48626f', '#5a7a8a'],
  ['#6b3a00', '#885116'],
  ['#1a3a4a', '#2a5a6a'],
  ['#3a2a1a', '#5a4a2a'],
];

function getCoverColor(id: string): string[] {
  const idx = id.charCodeAt(0) % PLACEHOLDER_COLORS.length;
  return PLACEHOLDER_COLORS[idx];
}

export function BookCard({ book, onPress, colors = Colors }: BookCardProps) {
  const [colors1, colors2] = getCoverColor(book.id);

  return (
    <TouchableOpacity onPress={onPress} style={styles.container} activeOpacity={0.85}>
      <View style={[styles.coverWrapper, { backgroundColor: colors.surfaceContainerLow }]}>
        {book.cover_image_path ? (
          <Image
            source={{ uri: `file://${book.cover_image_path}` }}
            style={styles.cover}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.placeholderCover, { backgroundColor: colors1 }]}>
            <Text style={styles.placeholderInitial}>
              {book.title.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {book.processing_status !== 'done' && book.processing_status !== 'failed' && (
          <View style={[styles.processingBadge, { backgroundColor: colors.primaryContainer }]}>
            <Text style={[styles.processingText, { color: colors.onPrimary }]}>
              {Math.round(book.processing_progress * 100)}%
            </Text>
          </View>
        )}
      </View>
      <View style={styles.meta}>
        <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={[styles.author, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
          {book.author}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxWidth: '50%',
    gap: Spacing.sm,
  },
  coverWrapper: {
    aspectRatio: 3 / 4,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    ...Shadow.card,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  placeholderCover: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInitial: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 48,
    color: 'rgba(255,255,255,0.9)',
  },
  processingBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  processingText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
  meta: {
    gap: 2,
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
  },
  author: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
});
