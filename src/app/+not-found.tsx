import { Compass } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Screen } from '@/components/layout/Screen';
import { useTheme } from '@/theme';

export default function NotFound(): React.JSX.Element {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', padding: theme.spacing.lg }}>
        <EmptyState
          variant="plain"
          icon={<Compass size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
          title="This page could not be found"
          message="The link may be old, or the content may have been moved."
          action={{ label: 'Go to Home', onPress: () => router.replace('/(tabs)') }}
        />
      </View>
    </Screen>
  );
}
