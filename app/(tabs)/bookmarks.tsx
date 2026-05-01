import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, StatusBar, Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { BottomNav } from '../../components/ui';
import { getBookmarkedChunks, toggleBookmark } from '../../lib/db/chunks';
import type { Chunk } from '../../lib/db/chunks';

type BookmarkedChunk = Chunk & { book_title: string; book_author: string };

// Accent colors for left-border visual differentiation per card
const ACCENTS = ['#006684', '#5a3e8a', '#8a3e3e', '#3e7a4a', '#8a6a1a'];

function getAccent(chunkIndex: number) {
  return ACCENTS[chunkIndex % ACCENTS.length];
}

export default function BookmarksScreen() {
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<BookmarkedChunk[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    getBookmarkedChunks().then((data) => {
      setBookmarks(data as BookmarkedChunk[]);
      setLoading(false);
    });
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleRemove = (chunk: BookmarkedChunk) => {
    Alert.alert(
      'Remove Bookmark',
      `Remove "${chunk.summary_title || 'this insight'}" from your saved wisdom?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await toggleBookmark(chunk.id);
            // Remove from local state instantly (no reload needed)
            setBookmarks((prev) => prev.filter((b) => b.id !== chunk.id));
          },
        },
      ]
    );
  };

  // Group by book
  const grouped = bookmarks.reduce<Record<string, { title: string; author: string; chunks: BookmarkedChunk[] }>>((acc, b) => {
    if (!acc[b.book_id]) {
      acc[b.book_id] = { title: b.book_title, author: b.book_author, chunks: [] };
    }
    acc[b.book_id].chunks.push(b);
    return acc;
  }, {});

  const groups = Object.entries(grouped);

  return (
    <View style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
      <SafeAreaView edges={['top']} style={{ backgroundColor: Colors.surface }}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.superTitle, { color: Colors.onSurfaceVariant }]}>Personal Collection</Text>
            <Text style={[styles.title, { color: Colors.onSurface }]}>Saved Wisdom</Text>
            <View style={[styles.underline, { backgroundColor: Colors.primary }]} />
          </View>
          <Text style={[styles.appName, { color: Colors.primary }]}>BookInShorts</Text>
        </View>
      </SafeAreaView>

      {groups.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: Colors.secondaryContainer }]}>
            <MaterialIcons name="bookmark-border" size={48} color={Colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: Colors.onSurface }]}>No Bookmarks Yet</Text>
          <Text style={[styles.emptySubtitle, { color: Colors.onSurfaceVariant }]}>
            While reading, tap the bookmark icon on any card to save key insights here.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/')}
            style={[styles.goLibraryBtn, { backgroundColor: Colors.primary }]}
          >
            <MaterialIcons name="auto-stories" size={16} color={Colors.onPrimary} />
            <Text style={[styles.goLibraryText, { color: Colors.onPrimary }]}>Go to Library</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={([bookId]) => bookId}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: [bookId, group] }) => (
            <View style={styles.bookGroup}>
              {/* Book header */}
              <View style={[styles.bookHeader, { backgroundColor: Colors.surfaceContainerLowest }]}>
                <View style={[styles.bookCover, { backgroundColor: Colors.primary }]}>
                  <Text style={styles.bookCoverInitial}>
                    {group.title.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.bookMeta}>
                  <Text style={[styles.bookTitle, { color: Colors.onSurface }]} numberOfLines={2}>
                    {group.title}
                  </Text>
                  <Text style={[styles.bookAuthor, { color: Colors.onSurfaceVariant }]}>
                    {group.author || 'Unknown Author'} • {group.chunks.length} bookmark{group.chunks.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              </View>

              {/* Bookmark cards */}
              {group.chunks.map((chunk) => {
                const accent = getAccent(chunk.chunk_index);
                // Best available content: key_quote > summary_text > original_text snippet
                const bodyText = chunk.key_quote || chunk.summary_text || chunk.original_text?.slice(0, 200) || null;
                const isQuote = !!chunk.key_quote;

                return (
                  <View
                    key={chunk.id}
                    style={[styles.chunkCard, { backgroundColor: Colors.surfaceContainerLowest, borderLeftColor: accent }]}
                  >
                    {/* Top row: page badge + remove button */}
                    <View style={styles.cardTopRow}>
                      <View style={[styles.pageBadge, { backgroundColor: accent + '22' }]}>
                        <Text style={[styles.pageBadgeText, { color: accent }]}>
                          Page {chunk.chunk_index + 1}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleRemove(chunk)}
                        style={styles.removeBtn}
                        hitSlop={10}
                      >
                        <MaterialIcons name="bookmark" size={20} color={accent} />
                      </TouchableOpacity>
                    </View>

                    {/* Chapter label */}
                    {chunk.chapter_label && chunk.chapter_label !== 'KEY INSIGHT' && (
                      <Text style={[styles.chunkChapter, { color: accent }]}>
                        {chunk.chapter_label.toUpperCase()}
                      </Text>
                    )}

                    {/* Title */}
                    {chunk.summary_title && chunk.summary_title !== 'Summary' && (
                      <Text style={[styles.chunkTitle, { color: Colors.onSurface }]}>
                        {chunk.summary_title}
                      </Text>
                    )}

                    {/* Body: quote or summary or raw text */}
                    {bodyText ? (
                      isQuote ? (
                        <View style={[styles.quoteBlock, { borderLeftColor: accent }]}>
                          <Text style={[styles.quoteText, { color: Colors.onSurfaceVariant }]} numberOfLines={4}>
                            "{bodyText}"
                          </Text>
                        </View>
                      ) : (
                        <Text style={[styles.summaryText, { color: Colors.onSurfaceVariant }]} numberOfLines={4}>
                          {bodyText}
                        </Text>
                      )
                    ) : (
                      <Text style={[styles.summaryText, { color: Colors.outline }]}>
                        No summary yet — open the reader and tap ↺ Retry on this page.
                      </Text>
                    )}

                    {/* Footer: open full text */}
                    <TouchableOpacity
                      onPress={() => router.push(`/content/${chunk.id}`)}
                      style={styles.chunkFooter}
                      hitSlop={6}
                    >
                      <MaterialIcons name="open-in-new" size={13} color={Colors.primary} />
                      <Text style={[styles.readMore, { color: Colors.primary }]}>Read full passage</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
          ListFooterComponent={
            groups.length > 0 ? (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/')}
                style={[styles.continueBtn, { backgroundColor: Colors.secondaryContainer }]}
                activeOpacity={0.8}
              >
                <MaterialIcons name="auto-stories" size={18} color={Colors.primary} />
                <Text style={[styles.continueBtnText, { color: Colors.primary }]}>Back to Library</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}

      <BottomNav colors={Colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  superTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginBottom: 2,
  },
  title: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 28,
  },
  underline: {
    width: 36,
    height: 3,
    borderRadius: 2,
    marginTop: 6,
  },
  appName: { fontFamily: 'Manrope_800ExtraBold', fontSize: 16 },
  list: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: 140,
    gap: Spacing.xl,
  },
  bookGroup: { gap: Spacing.md },
  bookHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    ...Shadow.card,
  },
  bookCover: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bookCoverInitial: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 18,
    color: 'white',
  },
  bookMeta: { flex: 1 },
  bookTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  bookAuthor: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  chunkCard: {
    borderRadius: Radius.xl,
    borderLeftWidth: 4,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  pageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  pageBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  removeBtn: {
    padding: 4,
  },
  chunkChapter: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  chunkTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    lineHeight: 21,
  },
  quoteBlock: {
    borderLeftWidth: 3,
    paddingLeft: Spacing.md,
    paddingVertical: 2,
    marginTop: 2,
  },
  quoteText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  summaryText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  chunkFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    paddingTop: 4,
  },
  readMore: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    borderRadius: Radius.full,
    marginTop: Spacing.md,
  },
  continueBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: 'Manrope_800ExtraBold', fontSize: 22, textAlign: 'center' },
  emptySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  goLibraryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 13,
    borderRadius: Radius.full,
    marginTop: Spacing.sm,
  },
  goLibraryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
});
