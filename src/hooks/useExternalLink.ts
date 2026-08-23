import { useCallback } from 'react';
import { Alert, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { useColors } from '@/theme';

/**
 * Opens links that leave the app.
 *
 * `http(s)` opens in an in-app browser tab (SFSafariViewController / Chrome Custom
 * Tab) so the user keeps their place and the app's chrome; `mailto:`, `tel:` and
 * app deep links hand off to the system. Every caller is a link the user tapped
 * deliberately, and the UI labels them as leaving the app — which is what both
 * stores expect.
 */
export function useExternalLink(): (url: string, label?: string) => Promise<void> {
  const colors = useColors();

  return useCallback(
    async (url: string, label = 'this link') => {
      try {
        if (/^https?:/i.test(url)) {
          await WebBrowser.openBrowserAsync(url, {
            toolbarColor: colors.background,
            controlsColor: colors.primary,
            enableBarCollapsing: true,
            presentationStyle: WebBrowser.WebBrowserPresentationStyle.AUTOMATIC,
          });
          return;
        }

        const supported = await Linking.canOpenURL(url);
        if (!supported) throw new Error('unsupported');
        await Linking.openURL(url);
      } catch {
        Alert.alert('Could not open', `Your device could not open ${label}.`);
      }
    },
    [colors.background, colors.primary],
  );
}
