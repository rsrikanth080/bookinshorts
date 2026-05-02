import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';

const TABS = [
  { label: 'Library', icon: 'auto-stories' as const, route: '/(tabs)/' },
  { label: 'Bookmarks', icon: 'bookmark' as const, route: '/(tabs)/bookmarks' },
  { label: 'Settings', icon: 'settings' as const, route: '/(tabs)/settings' },
];

interface BottomNavProps {
  colors?: typeof Colors;
}

export function BottomNav({ colors = Colors }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <BlurView
      intensity={60}
      tint="light"
      style={[styles.container, { paddingBottom: insets.bottom + 8 }]}
    >
      {TABS.map((tab) => {
        // Expo Router collapses (tabs) group — library root can appear as '/' or '/(tabs)/'
        const isActive =
          pathname === tab.route ||
          (tab.route === '/(tabs)/' && (pathname === '/' || pathname === '/(tabs)' || pathname === '/(tabs)/'));
        return (
          <TouchableOpacity
            key={tab.label}
            onPress={() => router.push(tab.route as Parameters<typeof router.push>[0])}
            style={[styles.tab, isActive && { backgroundColor: colors.secondaryContainer }]}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name={tab.icon}
              size={22}
              color={isActive ? colors.primary : colors.onSurfaceVariant}
            />
            <Text
              style={[
                styles.label,
                { color: isActive ? colors.primary : colors.onSurfaceVariant },
                isActive && { fontFamily: 'Inter_600SemiBold' },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: Spacing.md,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: 'rgba(248,249,250,0.85)',
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    gap: 2,
  },
  label: {
    ...Typography.labelSm,
    marginTop: 2,
  },
});
