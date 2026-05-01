import { useColorScheme } from 'react-native';
import { Colors, DarkColors } from '../../constants/theme';
import { useSettings } from './useSettings';

export function useTheme() {
  const systemScheme = useColorScheme();
  const { settings } = useSettings();
  const themePref = settings.theme ?? 'system';

  const isDark =
    themePref === 'dark' || (themePref === 'system' && systemScheme === 'dark');

  return {
    isDark,
    colors: isDark ? DarkColors : Colors,
    scheme: isDark ? 'dark' : 'light',
  };
}
