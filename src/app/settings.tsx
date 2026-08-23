import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { Chip } from '@/components/ui/Chip';
import { FontSizeControl } from '@/components/kalam/FontSizeControl';
import { LyricsView } from '@/components/kalam/LyricsView';
import { ALL_LANGUAGE_CODES, type LanguageCode, languageMeta, sortLanguages } from '@/data/models';
import {
  ensureNotificationPermission,
  getPermissionOutcome,
  openSystemNotificationSettings,
  type PermissionOutcome,
} from '@/notifications/permissions';
import { registerForPushNotifications } from '@/notifications/push';
import { cancelAllReminders } from '@/notifications/scheduler';
import { useReminderStore } from '@/store/reminderStore';
import {
  type NotificationPreferences,
  type ThemeMode,
  useSettingsStore,
} from '@/store/settingsStore';
import { readerFontSizeLabel } from '@/theme/typography';
import { useTheme } from '@/theme';

const THEME_SEGMENTS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const NOTIFICATION_ROWS: {
  key: keyof NotificationPreferences;
  label: string;
  hint: string;
}[] = [
  {
    key: 'eventReminders',
    label: 'Event reminders',
    hint: 'Reminders, plus reschedule/cancellation notices',
  },
  { key: 'announcements', label: 'New announcements', hint: 'Notices published by the markaz' },
  { key: 'kalamUpdates', label: 'New Kalam added', hint: 'When kalam or translations are added' },
];

export default function SettingsScreen(): React.JSX.Element {
  const theme = useTheme();

  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);
  const readerFontSize = useSettingsStore((state) => state.readerFontSize);
  const increase = useSettingsStore((state) => state.increaseReaderFontSize);
  const decrease = useSettingsStore((state) => state.decreaseReaderFontSize);
  const reset = useSettingsStore((state) => state.resetReaderFontSize);
  const preferredLanguage = useSettingsStore((state) => state.preferredKalamLanguage);
  const setPreferredLanguage = useSettingsStore((state) => state.setPreferredKalamLanguage);
  const notifications = useSettingsStore((state) => state.notifications);
  const setNotificationPreference = useSettingsStore((state) => state.setNotificationPreference);

  const activeReminders = useReminderStore((state) => Object.keys(state.reminders).length);
  const [permission, setPermission] = useState<PermissionOutcome>('denied');

  useEffect(() => {
    void getPermissionOutcome().then(setPermission);
  }, []);

  /**
   * Turning a category on asks for permission if it has not been granted yet —
   * the toggle is the user action that justifies the prompt.
   */
  const onToggleNotification = useCallback(
    async (key: keyof NotificationPreferences, value: boolean) => {
      if (value) {
        const outcome = await ensureNotificationPermission();
        setPermission(outcome);
        if (outcome !== 'granted') return;
      }
      setNotificationPreference(key, value);

      // Switching reminders off should also clear anything already scheduled,
      // otherwise the OS still fires notifications the user has just declined.
      if (key === 'eventReminders' && !value) await cancelAllReminders();

      // Push the updated preference to the server promptly — turning a category
      // off must actually stop the push, not just suppress it on this device.
      void registerForPushNotifications();
    },
    [setNotificationPreference],
  );

  const languages = sortLanguages(ALL_LANGUAGE_CODES.filter((code) => code !== 'en'));

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader title="Settings" subtitle="App preferences" />

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <ListGroup label="Appearance">
          <View style={{ padding: 16, gap: 16 }}>
            <View style={{ gap: 10 }}>
              <Text variant="bodyStrong">Theme</Text>
              <SegmentedControl
                layout="fill"
                segments={THEME_SEGMENTS}
                value={themeMode}
                onChange={setThemeMode}
                accessibilityLabel="Theme"
              />
            </View>

            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodyStrong">Reading text size</Text>
                <Text variant="caption" color="textMuted">
                  {readerFontSizeLabel(readerFontSize)}
                </Text>
              </View>
              <FontSizeControl
                variant="compact"
                size={readerFontSize}
                onIncrease={increase}
                onDecrease={decrease}
                onReset={reset}
              />
              <View
                style={{
                  padding: 14,
                  borderRadius: theme.radii.md,
                  backgroundColor: theme.colors.surfaceAlt,
                }}
              >
                <LyricsView
                  lyrics="Ya Nabi salam alaika"
                  language="ur-Latn"
                  fontSize={readerFontSize}
                />
              </View>
            </View>
          </View>
        </ListGroup>

        <ListGroup label="Notifications">
          {NOTIFICATION_ROWS.map((row, index) => (
            <View key={row.key}>
              <ListRow
                label={row.label}
                accessory={
                  <Toggle
                    value={notifications[row.key]}
                    onValueChange={(value) => void onToggleNotification(row.key, value)}
                    accessibilityLabel={row.label}
                    accessibilityHint={row.hint}
                  />
                }
                last={index === NOTIFICATION_ROWS.length - 1}
              />
            </View>
          ))}
        </ListGroup>

        {permission === 'blocked' ? (
          <View style={{ marginTop: -8, marginBottom: 20 }}>
            <ListRow
              label="Notifications are turned off for this app"
              value="Open settings"
              onPress={() => void openSystemNotificationSettings()}
              last
            />
          </View>
        ) : null}

        {activeReminders > 0 ? (
          <Text variant="caption" color="textMuted" style={{ marginTop: -10, marginBottom: 20 }}>
            {activeReminders} reminder{activeReminders === 1 ? '' : 's'} scheduled.
          </Text>
        ) : null}

        <ListGroup label="Reading language">
          <View style={{ padding: 16, gap: 10 }}>
            <Text variant="bodyStrong">Preferred Kalam language</Text>
            <Text variant="caption" color="textMuted">
              Kalam open in this language when it is available.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 4 }}>
              {languages.map((code: LanguageCode) => (
                <Chip
                  key={code}
                  label={languageMeta(code).label}
                  tone="neutral"
                  selected={code === preferredLanguage}
                  onPress={() => setPreferredLanguage(code)}
                />
              ))}
            </View>
          </View>
        </ListGroup>

        <Text variant="caption" color="textMuted">
          App language is English. More interface languages will follow, InshaAllah.
        </Text>
      </ScrollView>
    </Screen>
  );
}
