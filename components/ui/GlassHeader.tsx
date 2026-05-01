import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing } from '../../constants/theme';

interface GlassHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightIcon?: keyof typeof MaterialIcons.glyphMap;
  onRightPress?: () => void;
  rightIconFilled?: boolean;
  secondRightIcon?: keyof typeof MaterialIcons.glyphMap;
  onSecondRightPress?: () => void;
  colors?: typeof Colors;
}

export function GlassHeader({
  title,
  showBack = false,
  onBack,
  rightIcon,
  onRightPress,
  secondRightIcon,
  onSecondRightPress,
  colors = Colors,
}: GlassHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <BlurView
      intensity={60}
      tint="light"
      style={[styles.container, { paddingTop: insets.top + 8 }]}
    >
      <View style={styles.inner}>
        <View style={styles.left}>
          {showBack && (
            <TouchableOpacity onPress={onBack} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
          {title && (
            <Text style={[styles.title, { color: colors.primary }]} numberOfLines={1}>
              {title}
            </Text>
          )}
        </View>
        <View style={styles.right}>
          {secondRightIcon && (
            <TouchableOpacity onPress={onSecondRightPress} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name={secondRightIcon} size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
          {rightIcon && (
            <TouchableOpacity onPress={onRightPress} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name={rightIcon} size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    backgroundColor: 'rgba(248,249,250,0.85)',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.headlineSm,
    flex: 1,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 20,
  },
});
