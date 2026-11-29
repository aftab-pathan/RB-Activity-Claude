import { SearchX } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { KalamRow } from '@/components/kalam/KalamRow';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { SearchField } from '@/components/ui/SearchField';
import { Text } from '@/components/ui/Text';
import { SEARCH_DEBOUNCE_MS } from '@/config/constants';
import { useKalamSearch } from '@/features/kalam/hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { pluralise } from '@/lib/datetime';
import { useTheme } from '@/theme';

export default function KalamListScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  const { results, isPending, isError, error, refetch, isRefetching, data } =
    useKalamSearch(debounced);

  const searching = debounced.trim().length > 0;
  const subtitle = searching
    ? `${results.length} ${results.length === 1 ? 'result' : 'results'}`
    : `${pluralise(results.length, 'kalam', 'kalam')} · sorted A–Z`;

  return (
    <Screen>
      <AppHeader title="Kalam" subtitle={data ? subtitle : undefined} showBack={false} />
      <OfflineBanner />

      <FlatList
        data={results}
        keyExtractor={(kalam) => kalam.id}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // Virtualization tuning — see index.tsx. Search still runs client-side
        // against the full cached list; only rendering is windowed.
        initialNumToRender={10}
        maxToRenderPerBatch={10}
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
          <View style={{ paddingTop: 14, paddingBottom: 12, gap: 12 }}>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search Kalam"
              accessibilityLabel="Search kalam by title or author"
            />
            {data ? (
              <Text variant="caption" color="textMuted">
                {subtitle}
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <KalamRow kalam={item} index={index} onPress={() => router.push(`/kalam/${item.id}`)} />
        )}
        ListEmptyComponent={
          isPending ? (
            <LoadingState shape="rows" count={6} />
          ) : isError ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <EmptyState
              variant="plain"
              icon={<SearchX size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
              title={searching ? 'No Kalam Found' : 'No Kalam Yet'}
              message={
                searching
                  ? 'Try a different name or spelling.'
                  : 'Kalam will appear here once they are published, InshaAllah.'
              }
            />
          )
        }
      />
    </Screen>
  );
}
