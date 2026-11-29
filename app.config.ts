import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Environment-driven Expo configuration.
 *
 * `APP_VARIANT` selects the build flavour so development, preview (internal
 * testing) and production builds can be installed side by side and point at
 * different backends. See `eas.json` and `.env.example`.
 */
type Variant = 'development' | 'preview' | 'prodPreview' | 'production';

const VARIANT = (process.env.APP_VARIANT ?? 'development') as Variant;

const BUNDLE_ID = 'org.rabbaniactivities.app';

const VARIANTS: Record<Variant, { name: string; id: string; scheme: string }> = {
  development: { name: 'Rabbani (Dev)', id: `${BUNDLE_ID}.dev`, scheme: 'rabbani-dev' },
  preview: { name: 'Rabbani (Preview)', id: `${BUNDLE_ID}.preview`, scheme: 'rabbani-preview' },
  // Same shape as `preview` (an installable .apk, internal distribution) but
  // pointed at prod Supabase — see eas.json's `prodPreview` profile. A
  // distinct id/name so it installs side-by-side with any other build,
  // including the eventual real Play Store release, instead of colliding
  // with it.
  prodPreview: {
    name: 'Rabbani (Prod Preview)',
    id: `${BUNDLE_ID}.prodpreview`,
    scheme: 'rabbani-prodpreview',
  },
  production: { name: 'Rabbani Activities', id: BUNDLE_ID, scheme: 'rabbani' },
};

const flavour = VARIANTS[VARIANT];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: flavour.name,
  slug: 'rabbani-activities',
  version: '1.0.0',
  orientation: 'default',
  scheme: flavour.scheme,
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#FCFAF5',
  primaryColor: '#6E1F2F',
  assetBundlePatterns: ['assets/**/*'],
  ios: {
    bundleIdentifier: flavour.id,
    supportsTablet: true,
    buildNumber: '1',
    requireFullScreen: false,
    infoPlist: {
      CFBundleAllowMixedLocalizations: true,
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ['remote-notification'],
    },
    privacyManifests: {
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyTracking: false,
      NSPrivacyAccessedAPITypes: [
        {
          // Reading/writing preference and cache files (AsyncStorage, PDF cache).
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
      ],
    },
  },
  android: {
    package: flavour.id,
    versionCode: 1,
    // Left off deliberately: turning this on sets the OS-level
    // `enableOnBackInvokedCallback`, which routes the hardware back button/gesture
    // through Android's newer predictive-back callback instead of the classic
    // `onBackPressed()` path. React Navigation's back handling (the JS `BackHandler`
    // listener that lets a pushed screen — e.g. an event's details — pop back to
    // its tab instead of exiting) hooks into the classic path only; with the new
    // callback active, back on a pushed screen closed the app instead of
    // navigating, because JS never saw the event. Confirmed directly: a diagnostic
    // `BackHandler` listener never fired on a pushed screen while this was `true`.
    predictiveBackGestureEnabled: false,
    adaptiveIcon: {
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    // Deliberately minimal. POST_NOTIFICATIONS is required for event reminders on
    // Android 13+; SCHEDULE_EXACT_ALARM is intentionally NOT requested — reminders
    // use inexact alarms, which Play Store policy prefers and which are accurate
    // enough for a 30-minute-ahead reminder.
    permissions: ['android.permission.POST_NOTIFICATIONS'],
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.USE_EXACT_ALARM',
    ],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-system-ui',
    'expo-localization',
    'expo-web-browser',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 180,
        resizeMode: 'contain',
        backgroundColor: '#4A1420',
        dark: { backgroundColor: '#241012' },
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#6E1F2F',
        defaultChannel: 'event-reminders',
      },
    ],
    [
      'expo-font',
      {
        // Fonts are bundled at build time so the first paint is never unstyled.
        fonts: [
          './node_modules/@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf',
          './node_modules/@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf',
          './node_modules/@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf',
          './node_modules/@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf',
          './node_modules/@expo-google-fonts/cormorant-garamond/500Medium/CormorantGaramond_500Medium.ttf',
          './node_modules/@expo-google-fonts/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf',
          './node_modules/@expo-google-fonts/noto-nastaliq-urdu/400Regular/NotoNastaliqUrdu_400Regular.ttf',
          './node_modules/@expo-google-fonts/noto-nastaliq-urdu/600SemiBold/NotoNastaliqUrdu_600SemiBold.ttf',
          './node_modules/@expo-google-fonts/noto-sans-gujarati/400Regular/NotoSansGujarati_400Regular.ttf',
          './node_modules/@expo-google-fonts/noto-sans-gujarati/600SemiBold/NotoSansGujarati_600SemiBold.ttf',
          './node_modules/@expo-google-fonts/noto-sans-devanagari/400Regular/NotoSansDevanagari_400Regular.ttf',
          './node_modules/@expo-google-fonts/noto-sans-devanagari/600SemiBold/NotoSansDevanagari_600SemiBold.ttf',
        ],
      },
    ],
    ['expo-build-properties', { android: { usesCleartextTraffic: false } }],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: false,
  },
  extra: {
    variant: VARIANT,
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
    dataSource: process.env.EXPO_PUBLIC_DATA_SOURCE ?? 'local',
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'info@rabbaniactivities.org',
    supportPhone: process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? '+910000000000',
    privacyPolicyUrl:
      process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ?? 'https://rabbaniactivities.org/privacy',
    termsUrl: process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://rabbaniactivities.org/terms',
    eas: { projectId: process.env.EAS_PROJECT_ID ?? '' },
  },
});
