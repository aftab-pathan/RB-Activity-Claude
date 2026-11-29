import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { APP_TAGLINE } from '@/config/constants';
import { Text } from '@/components/ui/Text';
import { fonts } from '@/theme/typography';

import { BrandMark } from './BrandMark';
import { JaliPattern } from './JaliPattern';

/**
 * The opening screen.
 *
 * The native splash (a static mark on maroon, configured in `app.config.ts`) covers
 * the very first frames; this takes over from it seamlessly and stays up while
 * fonts, persisted settings and the query cache hydrate. Same background colour on
 * both, so the handover is invisible.
 */
export function SplashOverlay(): React.JSX.Element {
  return (
    <Animated.View
      exiting={FadeOut.duration(320)}
      style={[StyleSheet.absoluteFill, { backgroundColor: '#4A1420' }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Rabbani Activities is starting"
    >
      <LinearGradient
        colors={['#7C2434', '#4A1420', '#3A0F19']}
        locations={[0, 0.62, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <JaliPattern tile={340} opacity={0.2} />

      <Animated.View entering={FadeIn.duration(700)} style={styles.centre}>
        <BrandMark size={150} variant="outline" withWordmark />

        <Text
          allowFontScaling={false}
          style={{
            fontFamily: fonts.display,
            fontSize: 32,
            lineHeight: 36,
            color: '#FCFAF5',
            marginTop: 30,
          }}
        >
          Rabbani Activities
        </Text>

        <View style={styles.ornament}>
          <LinearGradient
            colors={['transparent', '#C6A15B']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.rule}
          />
          <View style={styles.diamond} />
          <LinearGradient
            colors={['#C6A15B', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.rule}
          />
        </View>

        <Text
          variant="caption"
          align="center"
          style={{ marginTop: 24, maxWidth: 250, color: 'rgba(243,238,228,0.72)', lineHeight: 22 }}
        >
          {APP_TAGLINE}
        </Text>
      </Animated.View>

      <ActivityIndicator color="#C6A15B" style={styles.spinner} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 26 },
  rule: { width: 44, height: 1 },
  diamond: { width: 7, height: 7, backgroundColor: '#C6A15B', transform: [{ rotate: '45deg' }] },
  spinner: { position: 'absolute', bottom: 64, alignSelf: 'center' },
});
