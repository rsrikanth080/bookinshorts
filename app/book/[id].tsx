import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, FlatList, StyleSheet, Dimensions, ActivityIndicator,
  Text, TouchableOpacity, StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Colors, Spacing } from '../../constants/theme';
import { SummaryCard } from '../../components/reader';
import { getBook } from '../../lib/db/books';
import { getChunksForBook, toggleBookmark } from '../../lib/db/chunks';
import { updateBook } from '../../lib/db/books';
import type { Book } from '../../lib/db/books';
import type { Chunk } from '../../lib/db/chunks';
import { processBookChunksWindow, retryChunk, SUMMARY_WINDOW_SIZE, SUMMARY_WINDOW_TRIGGER } from '../../lib/processing/queue';
import { useSpeech, buildNarration } from '../../lib/hooks/useSpeech';

const { height: SCREEN_HEIGHT } = Dimensions.get('screen'); // use 'screen' not 'window' to get full physical height

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [book, setBook] = useState<Book | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  // Track the chunk count at which we last triggered the next window, to avoid re-triggering
  const lastWindowTriggerRef = useRef<number>(0);

  const HEADER_HEIGHT = insets.top + 56;
  const NAV_HEIGHT = insets.bottom + 70;

  const load = useCallback(async () => {
    if (!id) return;
    const [b, c] = await Promise.all([getBook(id), getChunksForBook(id)]);
    setBook(b);
    // Only show done chunks
    const doneChunks = c.filter((ch) => ch.processing_status === 'done' || ch.summary_title);
    setChunks(doneChunks);
    const bIds = new Set(c.filter((ch) => ch.is_bookmarked).map((ch) => ch.id));
    setBookmarkedIds(bIds);

    // Restore reading position
    if (b && b.current_chunk_index > 0 && b.current_chunk_index < doneChunks.length) {
      setCurrentIndex(b.current_chunk_index);
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: b.current_chunk_index,
          animated: false,
        });
      }, 300);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Poll for new summarized chunks every 2s while book is still processing
  useEffect(() => {
    if (!book || book.processing_status === 'done' || book.processing_status === 'failed') return;
    const interval = setInterval(load, 2000);
    return () => clearInterval(interval);
  }, [book?.processing_status, load]);

  const chunksRef = useRef<Chunk[]>([]);
  const bookRef = useRef<Book | null>(null);

  // Keep refs in sync so the stable handleViewableItemsChanged callback can read latest values
  useEffect(() => {
    chunksRef.current = chunks;
    // When new chunks arrive, re-check the trigger in case user is already at the last chunk
    maybeLoadNextWindow(currentIndex);
  }, [chunks]);
  useEffect(() => { bookRef.current = book; }, [book]);

  const handleViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const idx = viewableItems[0].index ?? 0;
      setCurrentIndex(idx);
      if (id) updateBook(id, { current_chunk_index: idx }).catch(console.warn);

      // Trigger next window when user reaches the last real chunk
      maybeLoadNextWindow(idx);
    }
  }).current;

  // Extracted so it can also be called when chunks list updates
  const maybeLoadNextWindow = useCallback((idx: number) => {
    const visibleChunks = chunksRef.current;
    const currentBook = bookRef.current;
    if (
      currentBook &&
      currentBook.processing_status === 'summarizing' &&
      visibleChunks.length > 0 &&
      idx >= visibleChunks.length - 1 &&               // user is on the last visible chunk
      visibleChunks.length !== lastWindowTriggerRef.current  // haven't triggered for this count yet
    ) {
      lastWindowTriggerRef.current = visibleChunks.length;
      processBookChunksWindow(currentBook.id, SUMMARY_WINDOW_SIZE).catch(console.warn);
    }
  }, []);

  // ── Voice narration ──
  const { isPlaying, rate, stop: stopSpeech, toggle: toggleSpeech, restart: restartSpeech, changeRate } = useSpeech();

  // Stop narration whenever the user swipes to a different card
  useEffect(() => { stopSpeech(); }, [currentIndex]);

  const handleToggleSpeech = useCallback((chunk: Chunk) => {
    toggleSpeech(buildNarration(chunk.chapter_label, chunk.summary_title, chunk.summary_text, chunk.original_text));
  }, [toggleSpeech]);

  const handleRestartSpeech = useCallback((chunk: Chunk) => {
    restartSpeech(buildNarration(chunk.chapter_label, chunk.summary_title, chunk.summary_text, chunk.original_text));
  }, [restartSpeech]);

  const handleSkipNext = useCallback(() => {
    stopSpeech();
    const nextIndex = currentIndex + 1;
    if (nextIndex < chunks.length) {
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    }
  }, [stopSpeech, currentIndex, chunks.length]);

  const handleBookmark = useCallback(async (chunkId: string) => {
    const newVal = await toggleBookmark(chunkId);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      newVal ? next.add(chunkId) : next.delete(chunkId);
      return next;
    });
  }, []);

  const handleRetry = useCallback(async (chunkId: string) => {
    await retryChunk(chunkId);
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: Colors.surface }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!book) {
    return (
      <View style={[styles.loading, { backgroundColor: Colors.surface }]}>
        <Text style={{ color: Colors.onSurface, fontFamily: 'Inter_400Regular' }}>Book not found</Text>
      </View>
    );
  }

  if (chunks.length === 0) {
    const isFailed = book.processing_status === 'failed';
    const errorMsg = book.processing_error;
    return (
      <View style={[styles.loading, { backgroundColor: Colors.surface }]}>
        {isFailed ? (
          <MaterialIcons name="error-outline" size={48} color={Colors.error ?? '#ba1a1a'} />
        ) : (
          <ActivityIndicator size="large" color={Colors.primary} />
        )}
        <Text style={[styles.processingMsg, { color: Colors.onSurfaceVariant }]}>
          {isFailed
            ? 'AI summarization failed.'
            : `AI is summarizing your book...\n${Math.round(book.processing_progress * 100)}% complete`}
        </Text>
        {isFailed && errorMsg ? (
          <View style={[styles.errorBox, { backgroundColor: Colors.errorContainer ?? '#ffdad6', borderRadius: 16 }]}>
            <Text style={{ color: Colors.onErrorContainer ?? '#410002', fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, textAlign: 'center' }}>
              {errorMsg}
            </Text>
          </View>
        ) : isFailed ? (
          <Text style={[styles.processingMsg, { color: Colors.onSurfaceVariant, fontSize: 13 }]}>
            Check your AI settings and try again.
          </Text>
        ) : null}
        {isFailed && (
          <>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/settings')}
              style={[styles.actionBtn, { backgroundColor: Colors.secondaryContainer }]}
            >
              <MaterialIcons name="settings" size={18} color={Colors.primary} />
              <Text style={{ color: Colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Go to Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                const { updateBook } = await import('../../lib/db/books');
                const { resetStuckChunks } = await import('../../lib/db/chunks');
                const { processBookChunksWindow: startWindow } = await import('../../lib/processing/queue');
                await resetStuckChunks(book.id);
                // Reset failed chunks to pending
                const db = (await import('../../lib/db/schema')).getDatabase;
                const database = await db();
                await database.runAsync(
                  `UPDATE chunks SET processing_status = 'pending' WHERE book_id = ? AND processing_status = 'failed'`,
                  [book.id]
                );
                await updateBook(book.id, { processing_status: 'summarizing', processing_progress: 0, processing_error: null });
                startWindow(book.id).catch(console.warn);
                lastWindowTriggerRef.current = 0; // reset trigger tracking
                load();
              }}
              style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
            >
              <MaterialIcons name="refresh" size={18} color={Colors.onPrimary} />
              <Text style={{ color: Colors.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Retry Summarization</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontFamily: 'Inter_600SemiBold' }}>← Back to Library</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Append a loading sentinel card when still summarizing so user sees a spinner instead of dead end
  const isSummarizing = book.processing_status === 'summarizing';
  type ListItem = Chunk | { id: '__loading__'; isLoading: true };
  const listData: ListItem[] = isSummarizing ? [...chunks, { id: '__loading__', isLoading: true }] : chunks;

  return (
    <View style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" />

      {/* Fixed header */}
      <BlurView
        intensity={60}
        tint="light"
        style={[styles.header, { paddingTop: insets.top + 8 }]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: Colors.primary }]} numberOfLines={1}>
          BookInShorts
        </Text>
        <TouchableOpacity
          onPress={() => chunks[currentIndex] && handleBookmark(chunks[currentIndex].id)}
          style={styles.headerBtn}
          hitSlop={8}
        >
          <MaterialIcons
            name={bookmarkedIds.has(chunks[currentIndex]?.id) ? 'bookmark' : 'bookmark-border'}
            size={24}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </BlurView>

      {/* Vertical snap FlatList */}
      <FlatList
        ref={flatListRef}
        data={listData}
        keyExtractor={(c) => c.id}
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        getItemLayout={(_, index) => ({
          length: SCREEN_HEIGHT,
          offset: SCREEN_HEIGHT * index,
          index,
        })}
        onScrollToIndexFailed={(info) => {
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
          }, 200);
        }}
        renderItem={({ item }) => {
          // Loading sentinel card
          if ('isLoading' in item && item.isLoading) {
            return (
              <View style={[styles.loadingCard, { backgroundColor: Colors.surfaceContainerLow }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={[styles.loadingCardTitle, { color: Colors.onSurface }]}>
                  Generating next pages…
                </Text>
                <Text style={[styles.loadingCardSub, { color: Colors.onSurfaceVariant }]}>
                  {Math.round(book.processing_progress * 100)}% of book processed
                </Text>
              </View>
            );
          }
          const chunk = item as Chunk;
          return (
            <SummaryCard
              chunk={chunk}
              book={book}
              totalChunks={chunks.length}
              isBookmarked={bookmarkedIds.has(chunk.id)}
              onBookmark={() => handleBookmark(chunk.id)}
              onShowFull={() => router.push(`/content/${chunk.id}`)}
              onRetry={() => handleRetry(chunk.id)}
              isCurrentCard={chunk.chunk_index === currentIndex}
              isSpeaking={isPlaying && chunk.chunk_index === currentIndex}
              onToggleSpeech={() => handleToggleSpeech(chunk)}
              onRestartSpeech={() => handleRestartSpeech(chunk)}
              onSkipNext={handleSkipNext}
              speechRate={rate}
              onChangeRate={changeRate}
              colors={Colors}
              headerHeight={HEADER_HEIGHT}
              navHeight={NAV_HEIGHT}
            />
          );
        }}
      />

      {/* Fixed bottom nav */}
      <BlurView
        intensity={60}
        tint="light"
        style={[styles.bottomNav, { paddingBottom: insets.bottom + 8 }]}
      >
        <TouchableOpacity
          style={[styles.navTab, styles.navTabActive]}
          onPress={() => router.push('/(tabs)/')}
        >
          <MaterialIcons name="auto-stories" size={22} color={Colors.primary} />
          <Text style={[styles.navLabel, { color: Colors.primary, fontFamily: 'Inter_600SemiBold' }]}>Library</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navTab} onPress={() => router.push('/(tabs)/bookmarks')}>
          <MaterialIcons name="bookmark" size={22} color={Colors.onSurfaceVariant} />
          <Text style={[styles.navLabel, { color: Colors.onSurfaceVariant }]}>Bookmarks</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navTab} onPress={() => router.push('/(tabs)/settings')}>
          <MaterialIcons name="settings" size={22} color={Colors.onSurfaceVariant} />
          <Text style={[styles.navLabel, { color: Colors.onSurfaceVariant }]}>Settings</Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  processingMsg: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.xl,
  },
  errorBox: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    marginHorizontal: Spacing.xl,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  backBtn: { padding: Spacing.lg },
  loadingCard: {
    height: SCREEN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xxl,
  },
  loadingCardTitle: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 20,
    textAlign: 'center',
  },
  loadingCardSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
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
  headerBtn: { padding: 6 },
  headerTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 18,
    flex: 1,
    textAlign: 'center',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    zIndex: 50,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: 'rgba(248,249,250,0.85)',
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 8,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 2,
    borderRadius: 16,
  },
  navTabActive: {
    backgroundColor: Colors.secondaryContainer,
  },
  navLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
});
