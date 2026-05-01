import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { BottomNav } from '../../components/ui';
import { getBookmarkedChunks } from '../../lib/db/chunks';
import type { Chunk } from '../../lib/db/chunks';

type BookmarkedChunk = Chunk & { book_title: string; book_author: string };

export default function BookmarksScreen() {
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<BookmarkedChunk[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    getBookmarkedChunks().then((data) => {
      setBookmarks(data as BookmarkedChunk[]);
      setLoading(false);
    });
  }, []));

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
                    {group.author} • {group.chunks.length} bookmark{group.chunks.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              </View>

              {/* Bookmark chunks */}
              {group.chunks.map((chunk) => (
                <TouchableOpacity
                  key={chunk.id}
                  onPress={() => router.push(`/content/${chunk.id}`)}
                  style={[styles.chunkCard, { backgroundColor: Colors.surfaceContainerLowest }]}
                  activeOpacity={0.85}
                >
                  {chunk.chapter_label && (
                    <Text style={[styles.chunkChapter, { color: Colors.primary }]}>
                      {chunk.chapter_label.toUpperCase()}
                    </Text>
                  )}
                  <Text style={[styles.chunkTitle, { color: Colors.onSurface }]}>
                    {chunk.summary_title ?? 'Key Insight'}
                  </Text>
                  {chunk.key_quote ? (
                    <View style={[styles.quoteBlock, { borderLeftColor: Colors.primary }]}>
                      <Text style={[styles.quoteText, { color: Colors.onSurfaceVariant }]} numberOfLines={3}>
                        "{chunk.key_quote}"
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.summaryText, { color: Colors.onSurfaceVariant }]} numberOfLines={2}>
                      {chunk.summary_text}
                    </Text>
                  )}
                  <View style={styles.chunkFooter}>
                    <MaterialIcons name="open-in-new" size={14} color={Colors.outline} />
                    <Text style={[styles.readMore, { color: Colors.outline }]}>Read full passage</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
          ListFooterComponent={
            <View style={[styles.continueSection, { backgroundColor: Colors.surfaceContainerLow }]}>
              <Text style={[styles.continueTitle, { color: Colors.onSurface }]}>Continue Reading</Text>
              <Text style={[styles.continueSubtitle, { color: Colors.onSurfaceVariant }]}>
                {groups.length} book{groups.length !== 1 ? 's' : ''} with bookmarked passages waiting for you.
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/')}
                style={[styles.resumeBtn, { backgroundColor: Colors.primary }]}
              >
                <Text style={[styles.resumeBtnText, { color: Colors.onPrimary }]}>Resume Library</Text>
              </TouchableOpacity>
            </View>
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
    paddingBottom: 120,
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
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  chunkChapter: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  chunkTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  quoteBlock: {
    borderLeftWidth: 3,
    paddingLeft: Spacing.md,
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
  },
  readMore: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  continueSection: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  continueTitle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
  continueSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  resumeBtn: {
    paddingVertical: 12,
    borderRadius: Radius.full,
    alignItems: 'center',
    marginTop: 4,
  },
  resumeBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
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
});
