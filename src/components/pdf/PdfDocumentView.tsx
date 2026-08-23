import PdfRendererView from 'react-native-pdf-renderer';
import type { StyleProp, ViewStyle } from 'react-native';

export type PdfDocumentViewProps = {
  /** A `file://` (or `content://`) URI resolved by the repository. */
  uri: string;
  onPageChange?: (page: number, totalPages: number) => void;
  onError?: () => void;
  style?: StyleProp<ViewStyle>;
  maxZoom?: number;
};

/**
 * The single place the app touches a PDF rendering library.
 *
 * `react-native-pdf-renderer` draws with the platform's own engine — `PdfRenderer`
 * on Android, `PDFKit` on iOS — so there is no bundled JS renderer, no WebView, no
 * network round trip, and bundled documents open offline. Swapping the library
 * later means changing this file and nothing else.
 */
export function PdfDocumentView({
  uri,
  onPageChange,
  onError,
  style,
  maxZoom = 5,
}: PdfDocumentViewProps): React.JSX.Element {
  return (
    <PdfRendererView
      source={uri}
      style={style}
      maxZoom={maxZoom}
      distanceBetweenPages={16}
      {...(onPageChange ? { onPageChange } : {})}
      {...(onError ? { onError } : {})}
    />
  );
}
