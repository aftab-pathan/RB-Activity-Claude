import type { Script } from '@/theme/typography';

/**
 * Content languages.
 *
 * BCP-47 tags are used so the set can grow without touching call sites — adding
 * Marathi, for example, is one entry in `LANGUAGES` plus content from the backend.
 * `ur-Latn` is Roman Urdu: Urdu transliterated into Latin script, which reads
 * left-to-right even though the language itself is right-to-left.
 */
export type LanguageCode = 'en' | 'ur' | 'ur-Latn' | 'gu' | 'hi';

export type LanguageMeta = {
  readonly code: LanguageCode;
  /** English label, used in chips and settings rows. */
  readonly label: string;
  /** Endonym, shown where the design displays the language in its own script. */
  readonly nativeName: string;
  /** One or two glyphs for compact avatars (the Shijra list tiles). */
  readonly glyph: string;
  readonly script: Script;
};

export const LANGUAGES: Readonly<Record<LanguageCode, LanguageMeta>> = {
  en: { code: 'en', label: 'English', nativeName: 'English', glyph: 'En', script: 'latin' },
  ur: { code: 'ur', label: 'Urdu', nativeName: 'اردو', glyph: 'ار', script: 'arabic' },
  'ur-Latn': {
    code: 'ur-Latn',
    label: 'Roman Urdu',
    nativeName: 'Roman Urdu',
    glyph: 'Ro',
    script: 'latin',
  },
  gu: { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી', glyph: 'ગુ', script: 'gujarati' },
  hi: { code: 'hi', label: 'Hindi', nativeName: 'हिंदी', glyph: 'हि', script: 'devanagari' },
};

export const ALL_LANGUAGE_CODES = Object.keys(LANGUAGES) as LanguageCode[];

export function languageMeta(code: LanguageCode): LanguageMeta {
  return LANGUAGES[code];
}

export function isLanguageCode(value: string): value is LanguageCode {
  return value in LANGUAGES;
}

/** True when content in this language must be laid out right-to-left. */
export function isRtl(code: LanguageCode): boolean {
  return LANGUAGES[code].script === 'arabic';
}

/**
 * Orders languages for display. The design shows Kalam chips in the order
 * Gujarati · Hindi · Urdu · Roman Urdu; anything unknown sorts after those.
 */
const DISPLAY_ORDER: LanguageCode[] = ['gu', 'hi', 'ur', 'ur-Latn', 'en'];

export function sortLanguages(codes: readonly LanguageCode[]): LanguageCode[] {
  return [...codes].sort((a, b) => {
    const ai = DISPLAY_ORDER.indexOf(a);
    const bi = DISPLAY_ORDER.indexOf(b);
    return (ai === -1 ? DISPLAY_ORDER.length : ai) - (bi === -1 ? DISPLAY_ORDER.length : bi);
  });
}
