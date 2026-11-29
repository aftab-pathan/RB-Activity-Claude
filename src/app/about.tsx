import { ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { BrandMark } from '@/components/layout/BrandMark';
import { GradientPanel } from '@/components/layout/GradientPanel';
import { Screen } from '@/components/layout/Screen';
import { Divider } from '@/components/ui/Divider';
import { ListRow } from '@/components/ui/ListRow';
import { Surface } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { APP_TAGLINE } from '@/config/constants';
import { env } from '@/config/env';
import { useExternalLink } from '@/hooks/useExternalLink';
import { fonts } from '@/theme/typography';

export default function AboutScreen(): React.JSX.Element {
  const openLink = useExternalLink();

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader title="About" subtitle="Rabbani Activities" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <GradientPanel tile={260} style={{ paddingVertical: 32, alignItems: 'center' }}>
          <BrandMark size={86} variant="outline" />
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 27,
              color: '#FCFAF5',
              marginTop: 18,
            }}
          >
            About Rabbani Activities
          </Text>
        </GradientPanel>

        <View style={{ padding: 20, gap: 16 }}>
          <Text variant="callout" color="textSoft">
            Rabbani Activities gathers the programs, kalam and kitabs of the Rabbani Silsila in one
            place, so that Murideen anywhere can keep the gatherings, the Shijra Sharif and the
            teachings close at hand.
          </Text>

          <Divider />

          <View>
            <Text variant="h2" style={{ marginBottom: 10 }}>
              About the Rabbani Silsila
            </Text>
            <Text variant="callout" color="textSoft">
              The Silsila continues an unbroken chain of teachers, preserved in the Shijra Sharif
              and carried forward today across Gujarat. Programs are held in many cities — Halqa
              Sharif, mehfil and bayan — and every one of them is listed here, wherever it takes
              place.
            </Text>
          </View>

          <Surface radius="lg" style={{ overflow: 'hidden', marginTop: 4 }}>
            <ListRow label="Version" value={`${env.appVersion} (${env.buildNumber})`} />
            <ListRow label="Build" value={env.variant} />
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
          </Surface>

          <Text variant="caption" color="textMuted" align="center" style={{ lineHeight: 20 }}>
            {APP_TAGLINE}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
