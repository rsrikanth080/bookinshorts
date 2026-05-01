import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Radius, Shadow, Spacing } from '../../constants/theme';
import type { Book } from '../../lib/db/books';

interface ContinueReadingCardProps {
  book: Book;
  onPress: () => void;
  colors?: typeof Colors;
}

export function ContinueReadingCard({ book, onPress, colors = Colors }: ContinueReadingCardProps) {
  const progress = book.total_chunks > 0
    ? Math.round((book.current_chunk_index / book.total_chunks) * 100)
    : 0;

  const chunksLeft = book.total_chunks - book.current_chunk_index;

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.container, { backgroundColor: colors.surfaceContainerLowest }]}
      activeOpacity={0.9}
    >
      <View style={styles.coverWrapper}>
        {book.cover_image_path ? (
          <Image
            source={{ uri: `file://${book.cover_image_path}` }}
            style={styles.cover}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.placeholderCover, { backgroundColor: colors.primary }]}>
            <Text style={styles.placeholderInitial}>
              {book.title.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={[styles.progressLabel, { color: colors.primary }]}>
          {progress}% Completed
        </Text>
        <View style={styles.resumeRow}>
          <MaterialIcons name="sync" size={13} color={colors.onSurfaceVariant} />
          <Text style={[styles.resumeText, { color: colors.onSurfaceVariant }]}>
            Resuming from your last session...
          </Text>
        </View>
        <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={[styles.author, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
          {book.author}
        </Text>
        <TouchableOpacity
          onPress={onPress}
          style={[styles.resumeBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.resumeBtnText, { color: colors.onPrimary }]}>
            Resume • {chunksLeft} cards left
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.lg,
    alignItems: 'center',
    ...Shadow.ambient,
  },
  coverWrapper: {
    width: 90,
    height: 130,
    borderRadius: Radius.md,
    overflow: 'hidden',
    flexShrink: 0,
    ...Shadow.card,
    transform: [{ rotate: '-2deg' }],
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
    fontSize: 36,
    color: 'rgba(255,255,255,0.9)',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  progressLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  resumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  resumeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  title: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 18,
    lineHeight: 24,
  },
  author: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginBottom: 4,
  },
  resumeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  resumeBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
});
