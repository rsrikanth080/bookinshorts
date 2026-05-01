import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { MaterialIcons } from '@expo/vector-icons';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />

      {/* App name */}
      <View style={styles.header}>
        <Text style={[styles.appName, { color: Colors.primary }]}>BookInShorts</Text>
      </View>

      {/* Hero illustration */}
      <View style={styles.heroContainer}>
        <View style={[styles.heroCard, { backgroundColor: Colors.primaryContainer }]}>
          <MaterialIcons name="menu-book" size={80} color={Colors.onPrimary} />
        </View>
      </View>

      {/* Headline */}
      <View style={styles.textBlock}>
        <Text style={[styles.headline, { color: Colors.onSurface }]}>
          Your Personal{'\n'}Curator
        </Text>
        <View style={[styles.underline, { backgroundColor: Colors.primary }]} />
        <Text style={[styles.subtitle, { color: Colors.onSurfaceVariant }]}>
          Transform your PDFs into bite-sized, digestible insights.
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => router.push('/onboarding/how-it-works')}
          style={[styles.primaryBtn, { backgroundColor: Colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.primaryBtnText, { color: Colors.onPrimary }]}>
            Get Started
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/onboarding/ai-setup')}
          activeOpacity={0.7}
        >
          <Text style={[styles.secondaryLink, { color: Colors.onSurfaceVariant }]}>
            Already set up? Skip to AI setup
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
  appName: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 18,
  },
  heroContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    width: 200,
    height: 200,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#004d64',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 40,
    elevation: 12,
  },
  textBlock: {
    paddingBottom: Spacing.xxl,
  },
  headline: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 42,
    lineHeight: 50,
    marginBottom: Spacing.md,
  },
  underline: {
    width: 48,
    height: 3,
    borderRadius: 2,
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  actions: {
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  primaryBtn: {
    paddingVertical: 16,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  secondaryLink: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
});
