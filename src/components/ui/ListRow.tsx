import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Surface } from './Surface';

import { Text } from './Text';

export type ListRowProps = {
  label: string;
  value?: string;
  /** Rendered instead of the value + chevron, e.g. a switch. */
  accessory?: React.ReactNode;
  onPress?: () => void;
  icon?: React.ReactNode;
  last?: boolean;
  destructive?: boolean;
  accessibilityHint?: string;
  /** Adds "opens outside the app" semantics for external links. */
  external?: boolean;
};

/** A row inside a grouped settings/menu card. */
export function ListRow({
  label,
  value,
  accessory,
  onPress,
  icon,
  last = false,
  destructive = false,
  accessibilityHint,
  external = false,
}: ListRowProps): React.JSX.Element {
  const theme = useTheme();

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        minHeight: 52,
        ...(last ? {} : { borderBottomWidth: 1, borderBottomColor: theme.colors.divider }),
      }}
    >
      {icon}
      <Text
        variant="bodyStrong"
        style={{ flex: 1, color: destructive ? theme.colors.danger : theme.colors.text }}
        numberOfLines={2}
      >
        {label}
      </Text>
      {value ? (
        <Text variant="caption" color="textMuted" numberOfLines={1} style={{ maxWidth: 140 }}>
          {value}
        </Text>
      ) : null}
      {accessory ??
        (onPress ? <ChevronRight size={16} color={theme.colors.accent} strokeWidth={2} /> : null)}
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      {...(accessibilityHint
        ? { accessibilityHint }
        : external
          ? { accessibilityHint: 'Opens outside Rabbani Activities' }
          : {})}
      style={({ pressed }) => ({
        backgroundColor: pressed ? theme.colors.surfaceAlt : 'transparent',
      })}
    >
      {body}
    </Pressable>
  );
}

/** The card that groups rows under a gold eyebrow label. */
export function ListGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const theme = useTheme();

  return (
    <View style={{ marginBottom: 20 }}>
      <Text variant="overline" style={{ color: theme.colors.accentInk, marginBottom: 9 }}>
        {label}
      </Text>
      <Surface radius="lg" style={{ overflow: 'hidden' }}>
        {children}
      </Surface>
    </View>
  );
}
