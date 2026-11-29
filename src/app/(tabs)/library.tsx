import { LibraryBig } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { BookCard } from '@/components/library/BookCard';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { SearchField } from '@/components/ui/SearchField';
import { Text } from '@/components/ui/Text';
import { SEARCH_DEBOUNCE_MS } from '@/config/constants';
import { useBookSearch } from '@/features/library/hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useExternalLink } from '@/hooks/useExternalLink';
import { pluralise } from '@/lib/datetime';
import { useTheme } from '@/theme';

export default function LibraryScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const openLink = useExternalLink();

  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  const { results, isPending, isError, error, refetch, isRefetching, data } =
    useBookSearch(debounced);

  return (
    <Screen>
      <AppHeader
        title="Library"
        subtitle={data ? `${pluralise(data.length, 'book')} & kitabs` : undefined}
        showBack={false}
      />
      <OfflineBanner />

      <FlatList
        data={results}
        keyExtractor={(book) => book.id}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 32, gap: 13 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // Virtualization tuning — see (tabs)/index.tsx.
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search Books & Kitabs"
            accessibilityLabel="Search books by title or author"
            style={{ marginTop: 14, marginBottom: 14 }}
          />
        }
        renderItem={({ item }) => (
          <BookCard
            book={item}
            {...(item.downloadUrl
              ? { onDownload: () => void openLink(item.downloadUrl as string, item.title) }
              : {})}
            {...(item.pdfSource
              ? { onView: () => router.push(`/document/${item.id}?type=book`) }
              : {})}
          />
        )}
        ListFooterComponent={
          results.length > 0 ? (
            <Text variant="caption" color="textMuted" style={{ marginTop: 14 }}>
              Books without a PDF open on Google Drive or the publisher&apos;s site, outside the
              app.
            </Text>
          ) : null
        }
        ListEmptyComponent={
          isPending ? (
            <LoadingState shape="tiles" count={3} />
          ) : isError ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <EmptyState
              variant="plain"
              icon={<LibraryBig size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
              title="No Books Found"
              message={
                debounced
                  ? 'Try another title or author.'
                  : 'Kitabs will be added here, InshaAllah.'
              }
            />
          )
        }
      />
    </Screen>
  );
}
