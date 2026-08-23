import { ChevronLeft, Maximize2, Minimize2 } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorState } from '@/components/feedback/ErrorState';
import { PdfDocumentView } from '@/components/pdf/PdfDocumentView';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { type LanguageCode, isLanguageCode, languageMeta } from '@/data/models';
import { useShijraDocument, useShijraUri } from '@/features/shijra/hooks';
import { useBook, useBookUri } from '@/features/library/hooks';
import { useKalam, useKalamPdfUri } from '@/features/kalam/hooks';
import { useExternalLink } from '@/hooks/useExternalLink';
import { env } from '@/config/env';
import { AppError } from '@/lib/result';
import { useTheme } from '@/theme';

const CHROME_BG = '#1F1A18';
const PAGE_BG = '#2A2320';

type DocumentType = 'shijra' | 'book' | 'kalam';

function asDocumentType(value: string | undefined): DocumentType {
  return value === 'book' || value === 'kalam' ? value : 'shijra';
}

/** Normalises whichever content type is being viewed into one shape the screen renders. */
function useDocumentSource(
  type: DocumentType,
  id: string,
  language: string | undefined,
): {
  title: string;
  pageCount: number;
  uri: string | undefined;
  isError: boolean;
  error: unknown;
  refetch: () => void;
} {
  const shijraDoc = useShijraDocument(type === 'shijra' ? id : undefined);
  const shijraUri = useShijraUri(type === 'shijra' ? shijraDoc.data : undefined);

  const book = useBook(type === 'book' ? id : undefined);
  const bookUri = useBookUri(type === 'book' ? book.data : undefined);

  const kalamLanguage: LanguageCode | undefined =
    type === 'kalam' && language && isLanguageCode(language) ? language : undefined;
  const kalam = useKalam(type === 'kalam' ? id : undefined);
  const kalamUri = useKalamPdfUri(type === 'kalam' ? kalam.data : undefined, kalamLanguage);

  if (type === 'book') {
    return {
      title: book.data?.title ?? 'Book',
      pageCount: 0,
      uri: bookUri.data,
      isError: book.isError || bookUri.isError,
      error: book.error ?? bookUri.error,
      refetch: () => {
        void book.refetch();
        void bookUri.refetch();
      },
    };
  }

  if (type === 'kalam') {
    return {
      title: kalam.data?.title ?? 'Kalam',
      pageCount: 0,
      uri: kalamUri.data,
      isError: kalam.isError || kalamUri.isError,
      error: kalam.error ?? kalamUri.error,
      refetch: () => {
        void kalam.refetch();
        void kalamUri.refetch();
      },
    };
  }

  return {
    title: shijraDoc.data
      ? `${languageMeta(shijraDoc.data.language).label} Shijra Sharif`
      : 'Shijra Sharif',
    pageCount: shijraDoc.data?.pageCount ?? 0,
    uri: shijraUri.data,
    isError: shijraDoc.isError || shijraUri.isError,
    error: shijraDoc.error ?? shijraUri.error,
    refetch: () => {
      void shijraDoc.refetch();
      void shijraUri.refetch();
    },
  };
}

/**
 * In-app PDF viewer, shared by Shijra Sharif, Library books and Kalam PDF
 * renditions (`?type=shijra|book|kalam`, `?language=` for Kalam).
 *
 * Deliberately dark-chromed regardless of theme, the way every system PDF reader
 * is, so the page itself is the brightest thing on screen. Chrome can be hidden for
 * distraction-free reading, and the screen may rotate here even though the rest of
 * the app is portrait — a wide page is much easier to read in landscape.
 *
 * The design also showed a search control; the platform PDF engines expose no text
 * search API, so rather than ship a button that does nothing it has been replaced
 * by the immersive toggle. Text search can return if the renderer gains it.
 */
export default function DocumentScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const openLink = useExternalLink();
  const { id, type, language } = useLocalSearchParams<{
    id: string;
    type?: string;
    language?: string;
  }>();

  const documentType = asDocumentType(type);
  const source = useDocumentSource(documentType, id, language);

  const [page, setPage] = useState(1);
  // The renderer only reports the page count once it emits a page change, which on
  // Android means "once the reader scrolls". The document's own page count (when
  // known) fills the gap so the indicator is correct from the first frame.
  const [reportedPages, setReportedPages] = useState(0);
  const totalPages = reportedPages || source.pageCount;
  const [immersive, setImmersive] = useState(false);
  const [renderError, setRenderError] = useState(false);

  const goBack = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/shijra');
  };

  const failed = source.isError || renderError;

  return (
    <View style={{ flex: 1, backgroundColor: PAGE_BG }}>
      <StatusBar style="light" />

      {immersive ? null : (
        <View
          style={{
            paddingTop: insets.top + 10,
            paddingBottom: 12,
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: CHROME_BG,
          }}
        >
          <IconButton onPress={goBack} accessibilityLabel="Go back" size={36} tone="translucent">
            <ChevronLeft size={17} color="#E3CF9A" strokeWidth={2} />
          </IconButton>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="title" numberOfLines={1} style={{ fontSize: 14, color: '#FCFAF5' }}>
              {source.title}
            </Text>
            <Text variant="caption" style={{ color: 'rgba(243,238,228,0.6)' }}>
              {totalPages > 0 ? `Page ${page} of ${totalPages}` : 'Loading…'}
            </Text>
          </View>

          <IconButton
            onPress={() => setImmersive(true)}
            accessibilityLabel="Hide controls"
            size={36}
            tone="translucent"
          >
            <Maximize2 size={16} color="#E3CF9A" strokeWidth={2} />
          </IconButton>
        </View>
      )}

      <View style={{ flex: 1 }}>
        {failed ? (
          <ErrorState
            error={source.error ?? new AppError('unknown', 'The PDF could not be opened.')}
            title="Unable to load this document"
            onRetry={() => {
              setRenderError(false);
              source.refetch();
            }}
            secondaryAction={{
              label: 'Contact Us',
              onPress: () => void openLink(`mailto:${env.supportEmail}`, 'your mail app'),
            }}
          />
        ) : source.uri ? (
          <PdfDocumentView
            uri={source.uri}
            style={{ flex: 1, backgroundColor: PAGE_BG }}
            onPageChange={(current, total) => {
              // Both platforms report a zero-based index.
              setPage(current + 1);
              setReportedPages(total);
            }}
            onError={() => setRenderError(true)}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <ActivityIndicator color={theme.colors.accent} />
            <Text variant="caption" style={{ color: 'rgba(243,238,228,0.6)' }}>
              Opening {source.title}…
            </Text>
          </View>
        )}
      </View>

      {immersive ? (
        <View
          style={{
            position: 'absolute',
            right: 16,
            bottom: insets.bottom + 20,
          }}
        >
          <IconButton
            onPress={() => setImmersive(false)}
            accessibilityLabel="Show controls"
            size={44}
            tone="translucent"
          >
            <Minimize2 size={18} color="#E3CF9A" strokeWidth={2} />
          </IconButton>
        </View>
      ) : null}
    </View>
  );
}
