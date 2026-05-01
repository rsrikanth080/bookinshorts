import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../constants/theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    icon: 'upload-file' as const,
    title: 'Upload Your PDF',
    description: 'Drop any book, paper, or document. BookInShorts accepts PDFs from your device or directly via URL.',
  },
  {
    icon: 'auto-stories' as const,
    title: 'Read in Shorts',
    description: 'Swipe through AI-generated summaries of your books, designed like a feed for quick consumption.',
  },
  {
    icon: 'bookmark' as const,
    title: 'Save & Revisit',
    description: 'Bookmark your favourite insights. Your library syncs your progress so you never lose your place.',
  },
];

export default function HowItWorksScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const goNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      router.push('/onboarding/ai-setup');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.appName, { color: Colors.primary }]}>BookInShorts</Text>
        <TouchableOpacity onPress={() => router.push('/onboarding/ai-setup')}>
          <Text style={[styles.skip, { color: Colors.onSurfaceVariant }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.iconCard, { backgroundColor: Colors.surfaceContainerLow }]}>
              <View style={[styles.iconInner, { backgroundColor: Colors.secondaryContainer }]}>
                <MaterialIcons name={item.icon} size={52} color={Colors.primary} />
              </View>
            </View>
            <Text style={[styles.slideTitle, { color: Colors.onSurface }]}>{item.title}</Text>
            <Text style={[styles.slideDesc, { color: Colors.onSurfaceVariant }]}>{item.description}</Text>
          </View>
        )}
        keyExtractor={(_, i) => String(i)}
      />

      {/* Pagination dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === currentIndex ? Colors.primary : Colors.surfaceContainerHigh,
                width: i === currentIndex ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={goNext}
          style={[styles.nextBtn, { backgroundColor: Colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.nextBtnText, { color: Colors.onPrimary }]}>
            {currentIndex === SLIDES.length - 1 ? 'Connect AI →' : 'Next →'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
  appName: { fontFamily: 'Manrope_800ExtraBold', fontSize: 18 },
  skip: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  slide: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.xl,
  },
  iconCard: {
    width: 260,
    height: 260,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  iconInner: {
    width: 110,
    height: 110,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 28,
    textAlign: 'center',
    lineHeight: 36,
  },
  slideDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: Spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xl,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  actions: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  nextBtn: {
    paddingVertical: 16,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  nextBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
});
