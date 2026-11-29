import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { BookOpen, Home, Library, Menu } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme';

import { BrandMark } from './BrandMark';

const ICONS: Record<
  string,
  React.ComponentType<{ size: number; color: string; strokeWidth: number }>
> = {
  index: Home,
  kalam: BookOpen,
  library: Library,
  more: Menu,
};

const LABELS: Record<string, string> = {
  index: 'Home',
  kalam: 'Kalam',
  shijra: 'Shijra',
  library: 'Library',
  more: 'More',
};

/**
 * The five-tab bar with the raised ربانی button in the middle.
 *
 * Written by hand rather than styled from the default tab bar because the centre
 * button overflows the bar's bounds, which the stock component cannot express. The
 * bottom inset is honoured so the bar clears the iOS home indicator and Android's
 * gesture pill.
 */
export function TabBar({ state, navigation }: BottomTabBarProps): React.JSX.Element {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          paddingTop: 10,
          paddingHorizontal: 8,
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: theme.colors.background,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
        },
        Platform.OS === 'ios' ? theme.elevation.sm : null,
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = LABELS[route.name] ?? route.name;
        const Icon = ICONS[route.name];
        const tint = focused ? theme.colors.tabActive : theme.colors.tabInactive;

        const onPress = (): void => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = (): void => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            onLongPress={onLongPress}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-start',
              minHeight: MIN_TOUCH_TARGET,
              gap: route.name === 'shijra' ? 2 : 6,
              paddingVertical: route.name === 'shijra' ? 0 : 6,
            }}
          >
            {route.name === 'shijra' ? (
              <BrandMark
                size={54}
                style={{
                  marginTop: -26,
                  borderWidth: 0,
                  borderColor: theme.colors.background,
                  borderRadius: 27,
                  ...theme.elevation.md,
                }}
              />
            ) : Icon ? (
              <Icon size={22} color={tint} strokeWidth={1.8} />
            ) : null}
            <Text
              variant="label"
              weight="semibold"
              style={{
                fontSize: 10,
                lineHeight: 12,
                color: tint,
                marginTop: route.name === 'shijra' ? 2 : 0,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
