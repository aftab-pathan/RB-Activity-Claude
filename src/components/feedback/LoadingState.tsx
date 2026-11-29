import { View } from 'react-native';

import { Skeleton, SkeletonCard, SkeletonRow } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme';

export type LoadingStateProps = {
  /** Shapes the skeleton to the content it replaces, so the layout does not jump. */
  shape?: 'cards' | 'rows' | 'article' | 'tiles';
  count?: number;
};

/**
 * Skeletons rather than a spinner: the screen keeps its shape while loading, which
 * reads as faster and avoids the layout shift a centred spinner causes.
 */
export function LoadingState({ shape = 'cards', count = 3 }: LoadingStateProps): React.JSX.Element {
  const theme = useTheme();
  const items = Array.from({ length: count }, (_unused, index) => index);

  if (shape === 'article') {
    return (
      <View
        accessibilityLabel="Loading"
        accessibilityRole="progressbar"
        style={{ gap: 14, padding: theme.spacing.lg }}
      >
        <Skeleton width="55%" height={22} radius={8} />
        <Skeleton width="35%" height={12} />
        <View style={{ height: 8 }} />
        {items.map((index) => (
          <Skeleton key={index} width={index % 3 === 2 ? '70%' : '100%'} height={13} />
        ))}
      </View>
    );
  }

  if (shape === 'tiles') {
    return (
      <View
        accessibilityLabel="Loading"
        accessibilityRole="progressbar"
        style={{ gap: 12, padding: theme.spacing.lg }}
      >
        {items.map((index) => (
          <Skeleton key={index} height={78} radius={theme.radii.lg} />
        ))}
      </View>
    );
  }

  return (
    <View
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
      style={{ gap: shape === 'cards' ? 15 : 0, padding: theme.spacing.lg }}
    >
      {items.map((index) =>
        shape === 'cards' ? <SkeletonCard key={index} /> : <SkeletonRow key={index} />,
      )}
    </View>
  );
}
