import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  RefreshControl, StatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import { BookCard, ContinueReadingCard } from '../../components/library';
import { BottomNav, FAB } from '../../components/ui';
import { useBooks } from '../../lib/hooks/useBooks';
import type { Book } from '../../lib/db/books';
import { getLLMConfig } from '../../lib/llm';

export default function LibraryScreen() {
  const router = useRouter();
  const { books, recentBook, loading, reload, search } = useBooks();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [llmWarning, setLlmWarning] = useState<string | null>(null);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  // Check LLM config on focus and show a banner if it looks unconfigured
  useFocusEffect(useCallback(() => {
    getLLMConfig().then((config) => {
      const url = config.ollamaBaseUrl ?? '';
      const isLocalhost = /localhost|127\.0\.0\.1/.test(url);
      const needsApiKey = config.provider === 'ollama' && /ollama\.com/i.test(url) && !config.apiKey?.trim();
      if (config.provider === 'ollama' && isLocalhost) {
        setLlmWarning('Ollama is set to localhost — this won\'t work on a physical device. Go to Settings to update the URL.');
      } else if (needsApiKey) {
        setLlmWarning('Ollama cloud requires an API key. Go to Settings to add your key.');
      } else if (config.provider !== 'ollama' && !config.apiKey?.trim()) {
        setLlmWarning(`No API key set for ${config.provider}. Go to Settings to add your key.`);
      } else {
        setLlmWarning(null);
      }
    }).catch(() => setLlmWarning(null));
  }, []));

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    search(q);
  };

  const openBook = (book: Book) => {
    router.push(`/book/${book.id}`);
  };

  const hasDoneBooks = books.some((b) => b.processing_status === 'done');
  const isEmpty = books.length === 0;

  return (
    <View style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />

      {/* Custom header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: Colors.surface }}>
        <View style={styles.header}>
          {showSearch ? (
            <View style={[styles.searchBar, { backgroundColor: Colors.surfaceContainerHigh }]}>
              <MaterialIcons name="search" size={20} color={Colors.onSurfaceVariant} />
              <TextInput
                autoFocus
                style={[styles.searchInput, { color: Colors.onSurface }]}
                placeholder="Search books..."
                placeholderTextColor={Colors.outline}
                value={searchQuery}
                onChangeText={handleSearch}
              />
              <TouchableOpacity onPress={() => { setShowSearch(false); handleSearch(''); }}>
                <MaterialIcons name="close" size={20} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={[styles.headerTitle, { color: Colors.primary }]}>BookInShorts</Text>
              <TouchableOpacity onPress={() => setShowSearch(true)} hitSlop={8}>
                <MaterialIcons name="search" size={24} color={Colors.primary} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>

      <FlatList
        data={books.filter((b) => !recentBook || b.id !== recentBook.id || !hasDoneBooks)}
        keyExtractor={(b) => b.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={[styles.content, isEmpty && styles.emptyContent]}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* LLM warning banner */}
            {llmWarning && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/settings')}
                style={[styles.llmWarning, { backgroundColor: Colors.errorContainer ?? '#ffdad6' }]}
                activeOpacity={0.85}
              >
                <MaterialIcons name="warning-amber" size={18} color={Colors.error ?? '#ba1a1a'} />
                <Text style={[styles.llmWarningText, { color: Colors.onErrorContainer ?? '#410002' }]}>
                  {llmWarning}
                </Text>
                <MaterialIcons name="chevron-right" size={18} color={Colors.error ?? '#ba1a1a'} />
              </TouchableOpacity>
            )}
            {isEmpty ? (
              /* Empty state */
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: Colors.secondaryContainer }]}>
                  <MaterialIcons name="library-books" size={48} color={Colors.primary} />
                </View>
                <Text style={[styles.emptyTitle, { color: Colors.onSurface }]}>
                  Welcome to your Library
                </Text>
                <Text style={[styles.emptySubtitle, { color: Colors.onSurfaceVariant }]}>
                  This is your personal sanctuary for stories and knowledge. Start curating your collection today.
                </Text>
                <TouchableOpacity
                  onPress={() => router.push('/add-book')}
                  style={[styles.emptyBtn, { backgroundColor: Colors.primary }]}
                >
                  <MaterialIcons name="add" size={18} color={Colors.onPrimary} />
                  <Text style={[styles.emptyBtnText, { color: Colors.onPrimary }]}>
                    Add Your First Book
                  </Text>
                </TouchableOpacity>
                <View style={[styles.proTip, { backgroundColor: Colors.surfaceContainerLow }]}>
                  <MaterialIcons name="lightbulb" size={16} color={Colors.tertiary} />
                  <Text style={[styles.proTipText, { color: Colors.onSurfaceVariant }]}>
                    Tap the + button anytime to upload a new PDF
                  </Text>
                </View>
              </View>
            ) : (
              <>
                {/* Continue Reading */}
                {recentBook && hasDoneBooks && (
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: Colors.onSurface }]}>
                      Continue Reading
                    </Text>
                    <ContinueReadingCard
                      book={recentBook}
                      onPress={() => openBook(recentBook)}
                      colors={Colors}
                    />
                  </View>
                )}

                {/* Library grid header */}
                <View style={styles.gridHeader}>
                  <Text style={[styles.sectionTitle, { color: Colors.onSurface }]}>Your Library</Text>
                  <Text style={[styles.sortBtn, { color: Colors.primary }]}>Sort by Recent ▾</Text>
                </View>
              </>
            )}
          </>
        }
        renderItem={({ item, index }) => (
          <View style={[styles.gridItem, index % 2 === 0 ? { paddingRight: 6 } : { paddingLeft: 6 }]}>
            <BookCard book={item} onPress={() => openBook(item)} colors={Colors} />
          </View>
        )}
        ListFooterComponent={<View style={{ height: 120 }} />}
      />

      <FAB onPress={() => router.push('/add-book')} />
      <BottomNav colors={Colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  headerTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 20,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    padding: 0,
  },
  content: {
    paddingHorizontal: Spacing.xl,
  },
  emptyContent: {
    flexGrow: 1,
  },
  section: {
    marginBottom: Spacing.xxl,
  },
  sectionTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 24,
    marginBottom: Spacing.lg,
  },
  gridHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  sortBtn: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  gridRow: {
    gap: 0,
    marginBottom: Spacing.xl,
  },
  gridItem: {
    flex: 1,
    maxWidth: '50%',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    paddingTop: Spacing.xxl,
    gap: Spacing.lg,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 24,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    borderRadius: Radius.full,
    marginTop: Spacing.sm,
  },
  emptyBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  proTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    marginTop: Spacing.lg,
  },
  proTipText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  llmWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
  },
  llmWarningText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
});
