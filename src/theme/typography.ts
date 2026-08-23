import type { TextStyle } from 'react-native';

/**
 * Type scale and script-aware font selection.
 *
 * The UI face is Figtree; display/headings are Cormorant Garamond. Long-form
 * devotional content (Kalam lyrics, Shijra labels) is set in the Noto face for the
 * script it is written in, because Latin fallbacks render Nastaliq and Indic text
 * badly on both platforms.
 */

export const fonts = {
  displayMedium: 'CormorantGaramond_500Medium',
  display: 'CormorantGaramond_600SemiBold',
  regular: 'Figtree_400Regular',
  italic: 'Figtree_400Regular_Italic',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  boldItalic: 'Figtree_700Bold_Italic',
  urdu: 'NotoNastaliqUrdu_400Regular',
  urduBold: 'NotoNastaliqUrdu_600SemiBold',
  gujarati: 'NotoSansGujarati_400Regular',
  gujaratiBold: 'NotoSansGujarati_600SemiBold',
  devanagari: 'NotoSansDevanagari_400Regular',
  devanagariBold: 'NotoSansDevanagari_600SemiBold',
} as const;

export type FontToken = keyof typeof fonts;

export type TypeToken =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'body'
  | 'bodyStrong'
  | 'callout'
  | 'label'
  | 'caption'
  | 'overline'
  | 'mono';

type TypeStyle = Pick<
  TextStyle,
  'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing' | 'textTransform'
>;

export const typeScale: Record<TypeToken, TypeStyle> = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: 0.3 },
  h1: { fontFamily: fonts.display, fontSize: 25, lineHeight: 29, letterSpacing: 0.25 },
  h2: { fontFamily: fonts.display, fontSize: 18, lineHeight: 22, letterSpacing: 0.18 },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  title: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  callout: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 25 },
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  overline: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  mono: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, letterSpacing: 0.4 },
};

/**
 * Writing scripts the app renders content in. `latin` covers English and
 * Roman Urdu; `arabic` covers Urdu in the Nastaliq style.
 */
export type Script = 'latin' | 'arabic' | 'gujarati' | 'devanagari';

type ScriptFace = {
  /** Font family for regular weight. */
  regular: string;
  /** Font family for emphasised weight. */
  bold: string;
  /** Multiplier applied to the reader font size to get line height. */
  lineHeightRatio: number;
  /** Reading direction. */
  direction: 'ltr' | 'rtl';
  /** Default alignment for long-form content in this script. */
  align: 'left' | 'right' | 'center';
};

/**
 * Nastaliq needs far more vertical room than Latin or Indic scripts — the design
 * specifies 2.6 line-height for Urdu against 2.05 for everything else.
 */
export const scriptFaces: Record<Script, ScriptFace> = {
  latin: {
    regular: fonts.regular,
    bold: fonts.semibold,
    lineHeightRatio: 2.05,
    direction: 'ltr',
    align: 'center',
  },
  arabic: {
    regular: fonts.urdu,
    bold: fonts.urduBold,
    lineHeightRatio: 2.6,
    direction: 'rtl',
    align: 'right',
  },
  gujarati: {
    regular: fonts.gujarati,
    bold: fonts.gujaratiBold,
    lineHeightRatio: 2.05,
    direction: 'ltr',
    align: 'center',
  },
  devanagari: {
    regular: fonts.devanagari,
    bold: fonts.devanagariBold,
    lineHeightRatio: 2.05,
    direction: 'ltr',
    align: 'center',
  },
};

export const READER_FONT = {
  min: 15,
  max: 34,
  step: 2,
  default: 20,
} as const;

export function clampReaderFontSize(size: number): number {
  return Math.min(READER_FONT.max, Math.max(READER_FONT.min, Math.round(size)));
}

/** Human label for the reading-size setting, e.g. "Large · 22px". */
export function readerFontSizeLabel(size: number): string {
  const name = size <= 16 ? 'Small' : size <= 20 ? 'Medium' : size <= 26 ? 'Large' : 'Largest';
  return `${name} · ${size}px`;
}
