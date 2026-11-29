import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { MarqueeText } from '@/components/ui/MarqueeText';
import { Text } from '@/components/ui/Text';
import type { Kalam } from '@/data/models';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

export function KalamRow({
  kalam,
  index,
  onPress,
}: {
  kalam: Kalam;
  index: number;
  onPress: () => void;
}): React.JSX.Element {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${kalam.title}, by ${kalam.author}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingVertical: 15,
        paddingHorizontal: 4,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.divider,
        backgroundColor: pressed ? theme.colors.surfaceAlt : 'transparent',
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          backgroundColor: theme.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{ fontFamily: fonts.display, fontSize: 13, color: theme.colors.primary }}
          allowFontScaling={false}
        >
          {String(index + 1).padStart(2, '0')}
        </Text>
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <MarqueeText variant="title" style={{ marginBottom: 4 }}>
          {kalam.title}
        </MarqueeText>
        <MarqueeText variant="caption" color="textMuted">
          {`By ${kalam.author}`}
        </MarqueeText>
      </View>

      <ChevronRight size={17} color={theme.colors.accent} strokeWidth={2} />
    </Pressable>
  );
}
