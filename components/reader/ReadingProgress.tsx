import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';

interface ReadingProgressProps {
  total: number;
  current: number;
  colors?: typeof Colors;
}

export function ReadingProgress({ total, current, colors = Colors }: ReadingProgressProps) {
  const segments = Math.min(total, 8); // Max 8 visible segments
  const filled = Math.round((current / total) * segments);

  return (
    <View style={styles.container}>
      {Array.from({ length: segments }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.segment,
            {
              backgroundColor: i < filled ? colors.primary : colors.surfaceContainerHigh,
              flex: 1,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: Spacing.xl,
  },
  segment: {
    height: 3,
    borderRadius: 2,
  },
});
