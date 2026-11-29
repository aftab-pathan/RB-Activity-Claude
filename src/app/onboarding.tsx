import { ArrowRight, BellRing, BookOpen } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { REMINDER_LEAD_MINUTES } from '@/config/constants';
import { BrandMark } from '@/components/layout/BrandMark';
import { GradientPanel } from '@/components/layout/GradientPanel';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { ensureNotificationPermission } from '@/notifications/permissions';
import { registerForPushNotifications } from '@/notifications/push';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useTheme } from '@/theme';

type Slide = {
  key: string;
  title: string;
  body: string;
  icon?: React.ReactNode;
};

/**
 * Three-step introduction.
 *
 * The design's third step offered a community picker; that has been dropped, because
 * Rabbani Activities is a single platform — every user sees every program, wherever
 * it is held. The step now explains reminders and asks for notification permission
 * in context, which is what both app stores expect instead of a cold prompt at
 * launch.
 */
const SLIDES: Slide[] = [
  {
    key: 'events',
    title: 'Stay close to every gathering',
    body: `Halqa Sharif, mehfil and bayan from the Silsila — with the date, the place, and a reminder ${REMINDER_LEAD_MINUTES} minutes before.`,
  },
  {
    key: 'library',
    title: 'Kalam, Shijra and kitabs together',
    body: 'Read kalam in Gujarati, Hindi, Urdu and Roman Urdu, open the Shijra Sharif in your language, and reach the library in one place.',
  },
  {
    key: 'reminders',
    title: 'Never miss a program',
    body: `Turn on “Notify Me” for any program and Rabbani Activities will remind you ${REMINDER_LEAD_MINUTES} minutes before it begins. You can change this any time in Settings.`,
  },
];

export default function Onboarding(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);

  const complete = useOnboardingStore((state) => state.complete);
  const markAsked = useOnboardingStore((state) => state.markAskedForNotifications);

  const finish = useCallback(async () => {
    // Ask once, at the moment the value is explained — never at cold launch.
    await ensureNotificationPermission();
    void registerForPushNotifications();
    markAsked();
    complete();
    router.replace('/(tabs)');
  }, [complete, markAsked, router]);

  const skip = useCallback(() => {
    complete();
    router.replace('/(tabs)');
  }, [complete, router]);

  const goNext = useCallback(() => {
    if (index >= SLIDES.length - 1) {
      void finish();
      return;
    }
    const next = index + 1;
    setIndex(next);
    listRef.current?.scrollToIndex({ index: next, animated: true });
  }, [finish, index]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const page = Math.round(event.nativeEvent.contentOffset.x / width);
      setIndex((current) => (current === page ? current : page));
    },
    [width],
  );

  const isLast = index === SLIDES.length - 1;

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        getItemLayout={(_data, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
        renderItem={({ item, index: slideIndex }) => (
          <View style={{ width }}>
            <GradientPanel style={{ height: 250, alignItems: 'center', justifyContent: 'center' }}>
              {slideIndex === 0 ? (
                <BrandMark size={86} variant="outline" />
              ) : slideIndex === 1 ? (
                <BookOpen size={56} color="#E3CF9A" strokeWidth={1.2} />
              ) : (
                <BellRing size={56} color="#E3CF9A" strokeWidth={1.2} />
              )}
            </GradientPanel>

            <View style={{ padding: 26, paddingTop: 30 }}>
              <Text variant="h1" style={{ marginBottom: 12 }}>
                {item.title}
              </Text>
              <Text variant="callout" color="textSoft">
                {item.body}
              </Text>
            </View>
          </View>
        )}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          paddingHorizontal: 26,
          paddingBottom: 22,
          paddingTop: 12,
        }}
      >
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}
          style={{ flexDirection: 'row', gap: 7 }}
        >
          {SLIDES.map((slide, dotIndex) => (
            <View
              key={slide.key}
              style={{
                width: dotIndex === index ? 22 : 6,
                height: 6,
                borderRadius: theme.radii.pill,
                backgroundColor:
                  dotIndex === index ? theme.colors.primary : theme.colors.borderStrong,
              }}
            />
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {isLast ? null : (
            <Pressable onPress={skip} accessibilityRole="button" hitSlop={theme.hitSlop}>
              <Text variant="label" color="textMuted" weight="semibold">
                Skip
              </Text>
            </Pressable>
          )}
          <Button
            label={isLast ? 'Enter the app' : 'Next'}
            size="lg"
            onPress={goNext}
            {...(isLast
              ? {}
              : {
                  iconRight: (
                    <ArrowRight size={16} color={theme.colors.onPrimary} strokeWidth={2} />
                  ),
                })}
          />
        </View>
      </View>
    </Screen>
  );
}
