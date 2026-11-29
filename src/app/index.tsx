import { Redirect } from 'expo-router';

import { useOnboardingStore } from '@/store/onboardingStore';

/**
 * Entry gate. Rehydration is already guaranteed by the root layout's splash hold,
 * so this is a straight decision with no flash of the wrong screen.
 */
export default function Index(): React.JSX.Element {
  const completed = useOnboardingStore((state) => state.completed);
  return <Redirect href={completed ? '/(tabs)' : '/onboarding'} />;
}
