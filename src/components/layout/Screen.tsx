import { StatusBar } from 'expo-status-bar';
import { View, type ViewStyle } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

export type ScreenProps = {
  children: React.ReactNode;
  /** Which safe-area edges to inset. Screens with their own header omit `top`. */
  edges?: readonly Edge[];
  style?: ViewStyle;
  tone?: 'background' | 'surface';
  /** Forces a status-bar style, e.g. light content over the maroon home header. */
  statusBar?: 'light' | 'dark' | 'auto';
};

/** Root wrapper for every screen: background colour, safe areas and status bar. */
export function Screen({
  children,
  edges = ['top', 'left', 'right'],
  style,
  tone = 'background',
  statusBar = 'auto',
}: ScreenProps): React.JSX.Element {
  const theme = useTheme();
  const backgroundColor = theme.colors[tone];

  return (
    <View style={{ flex: 1, backgroundColor }}>
      <StatusBar style={statusBar === 'auto' ? (theme.isDark ? 'light' : 'dark') : statusBar} />
      <SafeAreaView edges={edges} style={[{ flex: 1 }, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
}
