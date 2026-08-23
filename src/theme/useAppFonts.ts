import { useFonts } from 'expo-font';

/**
 * Loads every face the app renders.
 *
 * Each weight is imported from its own subpath rather than from the package root.
 * The root entry re-exports every weight of the family, which makes Metro bundle all
 * of them — nine weights of Noto Sans Devanagari alone is roughly 2 MB of dead
 * payload in the shipped app.
 *
 * The same files are also embedded at build time by the `expo-font` config plugin,
 * so in a release build this resolves immediately; the hook is what makes Expo Go
 * and web work too.
 *
 * The Noto faces are not optional extras — Nastaliq, Gujarati and Devanagari all
 * render badly or not at all through the system fallback on one platform or the
 * other, and Kalam lyrics are the heart of the app.
 */
import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_700Bold_Italic } from '@expo-google-fonts/figtree/700Bold_Italic';
import { NotoNastaliqUrdu_400Regular } from '@expo-google-fonts/noto-nastaliq-urdu/400Regular';
import { NotoNastaliqUrdu_600SemiBold } from '@expo-google-fonts/noto-nastaliq-urdu/600SemiBold';
import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari/400Regular';
import { NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari/600SemiBold';
import { NotoSansGujarati_400Regular } from '@expo-google-fonts/noto-sans-gujarati/400Regular';
import { NotoSansGujarati_600SemiBold } from '@expo-google-fonts/noto-sans-gujarati/600SemiBold';

export function useAppFonts(): [boolean, Error | null] {
  return useFonts({
    Figtree_400Regular,
    Figtree_400Regular_Italic,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_700Bold_Italic,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    NotoNastaliqUrdu_400Regular,
    NotoNastaliqUrdu_600SemiBold,
    NotoSansGujarati_400Regular,
    NotoSansGujarati_600SemiBold,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_600SemiBold,
  });
}
