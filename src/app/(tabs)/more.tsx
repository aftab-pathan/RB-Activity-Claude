import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { BrandMark } from '@/components/layout/BrandMark';
import { Screen } from '@/components/layout/Screen';
import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { APP_TAGLINE } from '@/config/constants';
import { env } from '@/config/env';
import { useAnnouncements } from '@/features/announcements/hooks';
import { useExternalLink } from '@/hooks/useExternalLink';
import { readerFontSizeLabel } from '@/theme/typography';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme';

const THEME_LABELS = { light: 'Light', dark: 'Dark', system: 'System' } as const;

export default function MoreScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const openLink = useExternalLink();

  const themeMode = useSettingsStore((state) => state.themeMode);
  const readerFontSize = useSettingsStore((state) => state.readerFontSize);
  const notifications = useSettingsStore((state) => state.notifications);
  const announcements = useAnnouncements();

  const notificationsOn = Object.values(notifications).some(Boolean);

  return (
    <Screen>
      <AppHeader title="More" subtitle="Settings, about & support" showBack={false} />
      <OfflineBanner />

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            padding: 16,
            borderRadius: theme.radii.lg,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surfaceAlt,
            marginBottom: 20,
          }}
        >
          <BrandMark size={46} />
          <View style={{ flex: 1 }}>
            <Text variant="title" style={{ marginBottom: 3 }}>
              Rabbani Activities
            </Text>
            <Text variant="caption" color="textMuted">
              Programs from every place, in one list
            </Text>
          </View>
        </View>

        <ListGroup label="App preferences">
          <ListRow
            label="Theme"
            value={THEME_LABELS[themeMode]}
            onPress={() => router.push('/settings')}
          />
          <ListRow
            label="Notifications"
            value={notificationsOn ? 'On' : 'Off'}
            onPress={() => router.push('/settings')}
          />
          <ListRow
            label="Reading text size"
            value={readerFontSizeLabel(readerFontSize).split(' · ')[0]}
            onPress={() => router.push('/settings')}
            last
          />
        </ListGroup>

        <ListGroup label="About">
          <ListRow label="About Rabbani Activities" onPress={() => router.push('/about')} />
          <ListRow
            label="Announcements"
            value={
              announcements.data?.length ? `${announcements.data.length} published` : undefined
            }
            onPress={() => router.push('/announcements')}
          />
          <ListRow label="Notifications inbox" onPress={() => router.push('/notifications')} last />
        </ListGroup>

        <ListGroup label="Support & legal">
          <ListRow label="Contact Us" onPress={() => router.push('/contact')} />
          <ListRow
            label="Privacy Policy"
            external
            onPress={() => void openLink(env.privacyPolicyUrl, 'the privacy policy')}
          />
          <ListRow
            label="Terms & Conditions"
            external
            onPress={() => void openLink(env.termsUrl, 'the terms')}
            last
          />
        </ListGroup>

        <Text variant="caption" color="textMuted" align="center" style={{ lineHeight: 20 }}>
          Rabbani Activities · Version {env.appVersion} ({env.buildNumber}){'\n'}
          {APP_TAGLINE}
        </Text>
      </ScrollView>
    </Screen>
  );
}
