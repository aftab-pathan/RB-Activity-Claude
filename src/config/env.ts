import Constants from 'expo-constants';

/**
 * Typed, validated access to build-time configuration.
 *
 * Values come from `app.config.ts` -> `extra`, which reads `EXPO_PUBLIC_*`
 * environment variables. Nothing here is secret: `EXPO_PUBLIC_*` values are
 * inlined into the JS bundle and are readable by anyone with the binary.
 */

export type DataSourceMode = 'local' | 'http' | 'supabase';
export type AppVariant = 'development' | 'preview' | 'production';

type Extra = {
  variant?: string;
  apiBaseUrl?: string;
  dataSource?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supportEmail?: string;
  supportPhone?: string;
  privacyPolicyUrl?: string;
  termsUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

function asDataSource(value: string | undefined): DataSourceMode {
  if (value === 'http' || value === 'supabase') return value;
  return 'local';
}

function asVariant(value: string | undefined): AppVariant {
  return value === 'production' || value === 'preview' ? value : 'development';
}

export const env = {
  variant: asVariant(extra.variant),
  /**
   * Which data source backs the repositories. `local` serves bundled dummy
   * content with simulated latency; `http` talks to the real backend. Switching
   * is a config change — no UI code is aware of the difference.
   */
  dataSource: asDataSource(extra.dataSource),
  apiBaseUrl: extra.apiBaseUrl ?? '',
  /** Supabase project URL and publishable (anon) key. Both are public by design. */
  supabaseUrl: extra.supabaseUrl ?? '',
  supabaseAnonKey: extra.supabaseAnonKey ?? '',
  supportEmail: extra.supportEmail ?? 'info@rabbaniactivities.org',
  supportPhone: extra.supportPhone ?? '+910000000000',
  privacyPolicyUrl: extra.privacyPolicyUrl ?? 'https://rabbaniactivities.org/privacy',
  termsUrl: extra.termsUrl ?? 'https://rabbaniactivities.org/terms',

  get isProduction(): boolean {
    return this.variant === 'production';
  },
  get appVersion(): string {
    return Constants.expoConfig?.version ?? '1.0.0';
  },
  get buildNumber(): string {
    const ios = Constants.expoConfig?.ios?.buildNumber;
    const android = Constants.expoConfig?.android?.versionCode;
    return String(ios ?? android ?? '1');
  },
} as const;
