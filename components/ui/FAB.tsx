import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Shadow } from '../../constants/theme';

interface FABProps {
  onPress: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
}

// Bottom nav height breakdown:
//   paddingTop: 12  +  tab content: ~52  +  paddingBottom: (insets.bottom + 8)
// FAB sits 16px above the top edge of the nav bar.
const NAV_FIXED_HEIGHT = 72; // paddingTop(12) + tab(52) + paddingBottom(8)
const FAB_MARGIN = 16;

export function FAB({ onPress, icon = 'add' }: FABProps) {
  const insets = useSafeAreaInsets();
  const bottom = NAV_FIXED_HEIGHT + insets.bottom + FAB_MARGIN;

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.container, { bottom }]}
      activeOpacity={0.85}
    >
      <LinearGradient
        colors={['#004d64', '#006684']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <MaterialIcons name={icon} size={28} color="#ffffff" />
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 20,
    zIndex: 60,   // above BottomNav (zIndex 50)
    ...Shadow.ambient,
  },
  gradient: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
