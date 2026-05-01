import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { getChunk, toggleBookmark } from '../../lib/db/chunks';
import { getBook } from '../../lib/db/books';
import type { Chunk } from '../../lib/db/chunks';
import type { Book } from '../../lib/db/books';

export default function FullContentScreen() {
  const { chunkId } = useLocalSearchParams<{ chunkId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [chunk, setChunk] = useState<Chunk | null>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    if (!chunkId) return;
    getChunk(chunkId).then(async (c) => {
      setChunk(c);
      setIsBookmarked(!!c?.is_bookmarked);
      if (c?.book_id) {
        const b = await getBook(c.book_id);
        setBook(b);
      }
    });
  }, [chunkId]);

  const handleBookmark = async () => {
    if (!chunkId) return;
    const newVal = await toggleBookmark(chunkId);
    setIsBookmarked(newVal);
  };

  if (!chunk) return null;

  return (
    <View style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <BlurView
        intensity={60}
        tint="light"
        style={[styles.header, { paddingTop: insets.top + 8 }]}
      >
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: Colors.onSurface }]} numberOfLines={1}>
          {book?.title ?? 'Full Content'}
        </Text>
        <TouchableOpacity onPress={handleBookmark} hitSlop={8}>
          <MaterialIcons
            name={isBookmarked ? 'bookmark' : 'bookmark-border'}
            size={24}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </BlurView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Chapter label */}
        {chunk.chapter_label && (
          <Text style={[styles.chapterLabel, { color: Colors.primary }]}>
            {chunk.chapter_label.toUpperCase()}
          </Text>
        )}

        {/* Title */}
        <Text style={[styles.title, { color: Colors.onSurface }]}>
          {chunk.summary_title ?? 'Original Text'}
        </Text>

        {/* Key quote highlighted */}
        {chunk.key_quote && (
          <View style={[styles.quoteBlock, { borderLeftColor: Colors.primary, backgroundColor: Colors.surfaceContainerLowest }]}>
            <Text style={[styles.quoteText, { color: Colors.onSurfaceVariant }]}>
              "{chunk.key_quote}"
            </Text>
          </View>
        )}

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: Colors.surfaceContainerHigh }]} />
        <Text style={[styles.originalLabel, { color: Colors.onSurfaceVariant }]}>ORIGINAL TEXT</Text>

        {/* Full original text */}
        <Text style={[styles.bodyText, { color: Colors.onSurface }]}>
          {chunk.original_text}
        </Text>

        {/* Page info */}
        {chunk.page_range_start != null && (
          <View style={[styles.pageInfo, { backgroundColor: Colors.surfaceContainerLow }]}>
            <MaterialIcons name="info-outline" size={14} color={Colors.onSurfaceVariant} />
            <Text style={[styles.pageInfoText, { color: Colors.onSurfaceVariant }]}>
              Pages {chunk.page_range_start}–{chunk.page_range_end ?? chunk.page_range_start}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom continue button */}
      <BlurView
        intensity={60}
        tint="light"
        style={[styles.bottomBar, { paddingBottom: insets.bottom + 8 }]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.continueBtn, { backgroundColor: Colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.continueBtnText, { color: Colors.onPrimary }]}>
            Continue Reading
          </Text>
          <MaterialIcons name="arrow-forward" size={18} color={Colors.onPrimary} />
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    zIndex: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingBottom: 12,
    backgroundColor: 'rgba(248,249,250,0.85)',
  },
  headerTitle: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 16,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.md,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  chapterLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  title: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 24,
    lineHeight: 32,
  },
  quoteBlock: {
    borderLeftWidth: 4,
    paddingLeft: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
    borderRadius: Radius.sm,
  },
  quoteText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  divider: {
    height: 4,
    borderRadius: 2,
  },
  originalLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  bodyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 28,
  },
  pageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  pageInfoText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    backgroundColor: 'rgba(248,249,250,0.85)',
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    borderRadius: Radius.full,
  },
  continueBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
});
