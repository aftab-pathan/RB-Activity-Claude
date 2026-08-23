import { CloudOff, TriangleAlert } from 'lucide-react-native';
import { View, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { AppError } from '@/lib/result';
import { useTheme } from '@/theme';

export type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
  /** Secondary escape hatch, e.g. "Contact Us" when a document will not open. */
  secondaryAction?: { label: string; onPress: () => void };
  /** Overrides the message derived from the error. */
  title?: string;
  style?: ViewStyle;
};

/**
 * Turns any thrown value into something a reader can act on.
 *
 * Offline is treated as its own case rather than a generic failure, because the
 * useful thing to say is different: bundled content still works, and the fix is to
 * reconnect rather than to retry.
 */
export function ErrorState({
  error,
  onRetry,
  secondaryAction,
  title,
  style,
}: ErrorStateProps): React.JSX.Element {
  const theme = useTheme();
  const appError = AppError.from(error);
  const offline = appError.kind === 'offline' || appError.kind === 'network';

  const heading = title ?? (offline ? 'You appear to be offline' : 'Something went wrong');
  const message = offline
    ? 'Bundled Shijra PDFs still open. Events and announcements will refresh once you reconnect.'
    : appError.message;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={`${heading}. ${message}`}
      style={[{ paddingVertical: 40, paddingHorizontal: 24, alignItems: 'center' }, style]}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: theme.radii.pill,
          backgroundColor: theme.colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        {offline ? (
          <CloudOff size={24} color={theme.colors.accentInk} strokeWidth={1.6} />
        ) : (
          <TriangleAlert size={24} color={theme.colors.accentInk} strokeWidth={1.6} />
        )}
      </View>

      <Text variant="h2" align="center" style={{ marginBottom: 6 }}>
        {heading}
      </Text>
      <Text variant="caption" color="textMuted" align="center" style={{ maxWidth: 280 }}>
        {message}
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        {onRetry && appError.retryable ? (
          <Button label="Try again" onPress={onRetry} size="sm" />
        ) : null}
        {secondaryAction ? (
          <Button
            label={secondaryAction.label}
            onPress={secondaryAction.onPress}
            variant="secondary"
            size="sm"
          />
        ) : null}
      </View>
    </View>
  );
}
