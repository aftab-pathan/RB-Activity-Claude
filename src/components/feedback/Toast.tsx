import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';

export type ToastAction = { label: string; onPress: () => void };

export type ToastOptions = {
  message: string;
  action?: ToastAction;
  durationMs?: number;
  tone?: 'default' | 'danger';
};

type ToastContextValue = { show: (options: ToastOptions) => void; hide: () => void };

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Lightweight snackbar with an optional action — the "Reminder set · Undo"
 * confirmation from the design. Positioned above the tab bar and the home
 * indicator so it never covers navigation.
 */
export function ToastProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const show = useCallback((options: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(options);
    timer.current = setTimeout(() => setToast(null), options.durationMs ?? 4000);
  }, []);

  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOutDown.duration(160)}
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: insets.bottom + 96,
          }}
        >
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 13,
                paddingHorizontal: 16,
                borderRadius: theme.radii.lg,
                backgroundColor:
                  toast.tone === 'danger' ? theme.colors.danger : theme.colors.primaryPressed,
              },
              theme.elevation.lg,
            ]}
          >
            <Text variant="bodyStrong" style={{ flex: 1, color: '#FCFAF5' }}>
              {toast.message}
            </Text>
            {toast.action ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={toast.action.label}
                hitSlop={theme.hitSlop}
                onPress={() => {
                  toast.action?.onPress();
                  hide();
                }}
              >
                <Text variant="label" weight="semibold" style={{ color: '#E3CF9A' }}>
                  {toast.action.label}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside <ToastProvider>');
  return value;
}
