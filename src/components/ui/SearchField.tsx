import { Search, X } from 'lucide-react-native';
import { Platform, Pressable, TextInput, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

export type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  /** Announced to screen readers; defaults to the placeholder. */
  accessibilityLabel?: string;
  style?: ViewStyle;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
};

export function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  style,
  autoFocus,
  onSubmitEditing,
}: SearchFieldProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          height: 46,
          paddingHorizontal: 15,
          borderRadius: theme.radii.pill,
          backgroundColor: theme.colors.surfaceAlt,
          borderWidth: 1,
          borderColor: theme.colors.border,
        },
        style,
      ]}
    >
      <Search size={17} color={theme.colors.textMuted} strokeWidth={1.8} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        returnKeyType="search"
        clearButtonMode="never"
        autoCorrect={false}
        autoCapitalize="none"
        // iOS surfaces a system clear button; Android gets the explicit one below.
        style={{
          flex: 1,
          minWidth: 0,
          padding: 0,
          color: theme.colors.text,
          fontFamily: fonts.regular,
          fontSize: 14.5,
          ...(Platform.OS === 'android' ? { paddingVertical: 0 } : {}),
        }}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={theme.hitSlop}
          style={{
            width: 24,
            height: 24,
            borderRadius: theme.radii.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.primarySoft,
          }}
        >
          <X size={12} color={theme.colors.primary} strokeWidth={2.6} />
        </Pressable>
      ) : null}
    </View>
  );
}
