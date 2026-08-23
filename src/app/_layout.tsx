// Must run before anything imports @supabase/supabase-js (transitively, via
// @/data/container): Hermes does not fully implement the `URL` API supabase-js
// relies on, so this patches the global before that module graph evaluates.
import 'react-native-url-polyfill/auto';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { QUERY_CACHE_TIME_MS } from '@/config/constants';
import { ToastProvider } from '@/components/feedback/Toast';
import { SplashOverlay } from '@/components/layout/SplashOverlay';
import { useContentVersionSync } from '@/lib/contentVersionSync';
import { createQueryClient, queryPersister, subscribeToAppEnvironment } from '@/lib/queryClient';
import {
  getPermissionOutcome,
  initialiseNotifications,
  registerForPushNotifications,
  subscribeToDeliveredNotifications,
  subscribeToNotificationTaps,
} from '@/notifications';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useSettingsStore } from '@/store/settingsStore';
import { ThemeProvider, useTheme } from '@/theme';
import { useAppFonts } from '@/theme/useAppFonts';

// Hold the native splash until the JS app is ready to paint its own.
void SplashScreen.preventAutoHideAsync();

/** Upper bound on how long boot may block the UI before it starts anyway. */
const BOOT_TIMEOUT_MS = 6000;

export default function RootLayout(): React.JSX.Element {
  const [fontsLoaded, fontError] = useAppFonts();
  const settingsHydrated = useSettingsStore((state) => state.hydrated);
  const onboardingHydrated = useOnboardingStore((state) => state.hydrated);
  const [notificationsReady, setNotificationsReady] = useState(false);

  const queryClient = useMemo(() => createQueryClient(), []);

  useEffect(() => subscribeToAppEnvironment(), []);

  useEffect(() => {
    let cancelled = false;
    void initialiseNotifications().finally(() => {
      if (!cancelled) setNotificationsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => subscribeToDeliveredNotifications(), []);

  // Silent self-heal for returning users: if permission was already granted in a
  // past session, keep the device's server-side registration (token + prefs)
  // fresh without ever prompting. Also re-registers if the OS rotates the token
  // (e.g. after a restore-from-backup).
  useEffect(() => {
    void getPermissionOutcome().then((outcome) => {
      if (outcome === 'granted') void registerForPushNotifications();
    });
    const subscription = Notifications.addPushTokenListener(() => {
      void registerForPushNotifications();
    });
    return () => subscription.remove();
  }, []);

  // Failsafe: whatever goes wrong during boot, the app must not sit on the splash
  // screen forever. Worst case the UI starts with default settings and system fonts.
  const [bootTimedOut, setBootTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setBootTimedOut(true), BOOT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  // A font failing to load must not brick the app either — the UI degrades to
  // system faces rather than waiting.
  const ready =
    bootTimedOut || ((fontsLoaded || fontError != null) && settingsHydrated && onboardingHydrated);

  // Hide the native splash from an effect rather than an `onLayout` callback: the
  // root view lays out once, long before fonts and persisted state are ready, so
  // an `onLayout` guard would simply never fire again and the splash would stick.
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: queryPersister, maxAge: QUERY_CACHE_TIME_MS }}
        >
          <ThemeProvider>
            <ToastProvider>
              <AppShell ready={ready && notificationsReady} />
            </ToastProvider>
          </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppShell({ ready }: { ready: boolean }): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();

  useContentVersionSync();

  // Tapping a notification opens whatever screen its payload names.
  useEffect(
    () =>
      subscribeToNotificationTaps((href) => {
        router.push(href as never);
      }),
    [router],
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
          // Lets the Android predictive-back gesture animate the outgoing screen.
          gestureEnabled: true,
          // Portrait everywhere except the PDF viewer, which opts back in below —
          // a wide Shijra page is far easier to read in landscape.
          orientation: 'portrait',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="reader/[id]" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen
          name="document/[id]"
          options={{ animation: 'fade_from_bottom', orientation: 'all' }}
        />
      </Stack>
      {ready ? null : <SplashOverlay />}
    </View>
  );
}
