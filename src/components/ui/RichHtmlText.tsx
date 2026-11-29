import { useMemo } from 'react';
import { Text as RNText, View, type TextStyle } from 'react-native';

import { useExternalLink } from '@/hooks/useExternalLink';
import { parseRichHtml, type RichSpan, type TextAlign } from '@/lib/richHtml';
import { useTheme } from '@/theme';
import { fonts, type TypeToken } from '@/theme/typography';

import { Text, type TextProps } from './Text';

export type RichHtmlTextProps = Omit<TextProps, 'children'> & {
  children: string;
  /** Vertical gap between paragraphs and list blocks, in px. */
  paragraphGap?: number;
};

function fontFamilyFor(bold: boolean, italic: boolean): string | undefined {
  if (bold && italic) return fonts.boldItalic;
  if (bold) return fonts.bold;
  if (italic) return fonts.italic;
  return undefined;
}

function decorationFor(
  underline: boolean,
  strikethrough: boolean,
): TextStyle['textDecorationLine'] {
  if (underline && strikethrough) return 'underline line-through';
  if (underline) return 'underline';
  if (strikethrough) return 'line-through';
  return undefined;
}

/** Renders one `RichSpan`, including a tappable link when it carries an `href`. */
function Span({
  span,
  linkColor,
  onOpenLink,
}: {
  span: RichSpan;
  linkColor: string;
  onOpenLink: (url: string) => void;
}): React.JSX.Element {
  const style: TextStyle = {
    fontFamily: fontFamilyFor(Boolean(span.bold), Boolean(span.italic)),
    color: span.href ? linkColor : span.color,
    backgroundColor: span.backgroundColor,
    fontSize: span.fontSize,
    textDecorationLine: decorationFor(Boolean(span.underline), Boolean(span.strikethrough)),
  };

  if (span.href) {
    const url = span.href;
    return (
      <RNText
        style={style}
        onPress={() => onOpenLink(url)}
        accessibilityRole="link"
        accessibilityHint="Opens outside Rabbani Activities"
      >
        {span.text}
      </RNText>
    );
  }

  return <RNText style={style}>{span.text}</RNText>;
}

/**
 * Renders the app's rich-text HTML — bold, italic, underline, strikethrough,
 * custom colors and font sizes, headings, bullet/numbered lists and links —
 * exactly as authored by the admin's WYSIWYG editor. See `parseRichHtml` for
 * what is understood and how unsafe/unknown input degrades.
 *
 * `style`/`variant`/`color` set the base look for plain text, same as the
 * `Text` this replaces; a heading block always uses the app's own `h2`/`h3`
 * type scale rather than an admin-picked size, so structure stays consistent
 * with the rest of the app even though inline sizes are free-form.
 */
export function RichHtmlText({
  children,
  style,
  paragraphGap = 12,
  variant,
  ...rest
}: RichHtmlTextProps): React.JSX.Element {
  const theme = useTheme();
  const openLink = useExternalLink();
  const blocks = useMemo(() => parseRichHtml(children), [children]);

  return (
    <View style={{ gap: paragraphGap }}>
      {blocks.map((block, blockIndex) => {
        if (block.type === 'list') {
          return (
            <View key={blockIndex} style={{ gap: 6 }}>
              {block.items.map((spans, itemIndex) => (
                <View key={itemIndex} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text variant={variant} {...rest} style={style}>
                    {block.ordered ? `${itemIndex + 1}.` : '•'}
                  </Text>
                  <Text variant={variant} {...rest} style={[style, { flex: 1 }]}>
                    {spans.map((span, spanIndex) => (
                      <Span
                        key={spanIndex}
                        span={span}
                        linkColor={theme.colors.primary}
                        onOpenLink={openLink}
                      />
                    ))}
                  </Text>
                </View>
              ))}
            </View>
          );
        }

        const align: TextAlign | undefined = block.align;
        const headingVariant: TypeToken | undefined =
          block.heading === 2 ? 'h2' : block.heading === 3 ? 'h3' : undefined;
        return (
          <Text
            key={blockIndex}
            variant={headingVariant ?? variant}
            {...rest}
            align={align}
            style={style}
          >
            {block.spans.map((span, spanIndex) => (
              <Span
                key={spanIndex}
                span={span}
                linkColor={theme.colors.primary}
                onOpenLink={openLink}
              />
            ))}
          </Text>
        );
      })}
    </View>
  );
}
