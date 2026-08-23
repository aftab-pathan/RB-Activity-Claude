import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { EventCard } from '@/components/events/EventCard';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { QueryBoundary } from '@/components/feedback/QueryBoundary';
import { KalamRow } from '@/components/kalam/KalamRow';
import { LyricsView } from '@/components/kalam/LyricsView';
import { AppError } from '@/lib/result';
import { ThemeProvider } from '@/theme';

import { makeEvent } from './support/fakeDataSource';

/** Renders inside the theme provider. `render` is async in RNTL 14. */
const wrap = async (node: ReactNode): Promise<void> => {
  await render(<ThemeProvider>{node}</ThemeProvider>);
};

describe('EventCard', () => {
  const event = makeEvent({
    id: 'evt-1',
    title: 'Halqa Sharif',
    startsAt: '2026-08-18T15:00:00.000Z',
  });

  it('shows the category, title, speaker and venue', async () => {
    await wrap(<EventCard event={event} onPress={jest.fn()} />);

    // Title and category label happen to match for a Halqa Sharif — both render.
    expect(screen.getAllByText('Halqa Sharif')).toHaveLength(2);
    expect(screen.getByText('Maulana Abdul Qadir — Muqarrir')).toBeOnTheScreen();
    expect(screen.getByText('Masjid-e-Rabbani, Surat')).toBeOnTheScreen();
  });

  it('is announced to a screen reader as one button with full context', async () => {
    await wrap(<EventCard event={event} onPress={jest.fn()} />);
    expect(screen.getByLabelText('Halqa Sharif: Halqa Sharif')).toBeOnTheScreen();
  });

  it('marks a cancelled program', async () => {
    await wrap(<EventCard event={{ ...event, cancelled: true }} onPress={jest.fn()} />);
    expect(screen.getByText('Cancelled')).toBeOnTheScreen();
  });

  it('opens the program when tapped', async () => {
    const onPress = jest.fn();
    await wrap(<EventCard event={event} onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText('Halqa Sharif: Halqa Sharif'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows the cover photo unless it has been hidden on the card', async () => {
    const cover = { kind: 'remote' as const, url: 'https://x/cover.jpg' };

    const shown = await render(
      <ThemeProvider>
        <EventCard event={{ ...event, cover }} onPress={jest.fn()} />
      </ThemeProvider>,
    );
    expect(shown.getByLabelText('Cover image for Halqa Sharif')).toBeOnTheScreen();

    const hidden = await render(
      <ThemeProvider>
        <EventCard event={{ ...event, cover, hideCoverOnCard: true }} onPress={jest.fn()} />
      </ThemeProvider>,
    );
    expect(hidden.queryByLabelText('Cover image for Halqa Sharif')).toBeNull();
  });
});

describe('KalamRow', () => {
  it('numbers rows from one, zero-padded', async () => {
    await wrap(
      <KalamRow
        kalam={{ id: 'k', title: 'Ya Nabi', author: 'Imam al-Busiri', renditions: [] }}
        index={0}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByText('01')).toBeOnTheScreen();
    expect(screen.getByText('By Imam al-Busiri')).toBeOnTheScreen();
  });
});

describe('LyricsView', () => {
  it('lays Nastaliq Urdu out right-to-left with generous leading', async () => {
    await wrap(<LyricsView lyrics="یا نبی سلام علیکم" language="ur" fontSize={20} />);

    const node = screen.getByText('یا نبی سلام علیکم');
    expect(node.props.style).toMatchObject({
      writingDirection: 'rtl',
      textAlign: 'right',
      lineHeight: 52, // 20 × 2.6
    });
  });

  it('keeps Roman Urdu left-to-right and centred', async () => {
    await wrap(<LyricsView lyrics="Ya Nabi salam alaika" language="ur-Latn" fontSize={20} />);

    const node = screen.getByText('Ya Nabi salam alaika');
    expect(node.props.style).toMatchObject({
      writingDirection: 'ltr',
      textAlign: 'center',
      lineHeight: 41, // 20 × 2.05
    });
  });

  it('ignores OS font scaling, because the reader controls the size itself', async () => {
    await wrap(<LyricsView lyrics="Ya Nabi" language="ur-Latn" fontSize={20} />);
    expect(screen.getByText('Ya Nabi').props.allowFontScaling).toBe(false);
  });
});

describe('states', () => {
  it('offers a retry for a retryable error', async () => {
    const onRetry = jest.fn();
    await wrap(
      <ErrorState error={new AppError('server', 'The server is busy.')} onRetry={onRetry} />,
    );

    await fireEvent.press(screen.getByLabelText('Try again'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('hides retry for an error retrying cannot fix', async () => {
    await wrap(
      <ErrorState
        error={new AppError('notFound', 'Gone.', { retryable: false })}
        onRetry={jest.fn()}
      />,
    );
    expect(screen.queryByLabelText('Try again')).toBeNull();
  });

  it('explains that bundled documents still work when offline', async () => {
    await wrap(<ErrorState error={new AppError('network', 'no route')} />);
    expect(screen.getByText('You appear to be offline')).toBeOnTheScreen();
    expect(screen.getByText(/Bundled Shijra PDFs still open/)).toBeOnTheScreen();
  });

  it('renders an empty state with an action', async () => {
    const onPress = jest.fn();
    await wrap(
      <EmptyState
        title="No Past Events"
        message="Completed activities will be preserved here, InshaAllah."
        action={{ label: 'Browse events', onPress }}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Browse events'));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('QueryBoundary', () => {
  const base = { refetch: jest.fn(), error: null };

  it('shows a skeleton while pending', async () => {
    await wrap(
      <QueryBoundary query={{ ...base, data: undefined, isPending: true, isError: false } as never}>
        {() => <></>}
      </QueryBoundary>,
    );
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
  });

  it('shows the empty state when the data is empty', async () => {
    await wrap(
      <QueryBoundary
        query={{ ...base, data: [], isPending: false, isError: false } as never}
        isEmpty={(items: unknown[]) => items.length === 0}
        empty={{ title: 'Nothing here', message: 'Come back later.' }}
      >
        {() => <></>}
      </QueryBoundary>,
    );
    expect(screen.getByText('Nothing here')).toBeOnTheScreen();
  });

  it('keeps rendering cached data even when a background refetch failed', async () => {
    await wrap(
      <QueryBoundary
        query={
          {
            ...base,
            data: ['cached'],
            isPending: false,
            isError: true,
            error: new AppError('network', 'offline'),
          } as never
        }
      >
        {(items: string[]) => <EmptyState title={items[0] as string} message="from cache" />}
      </QueryBoundary>,
    );
    // The reader should never lose what they already had because a refresh failed.
    expect(screen.getByText('cached')).toBeOnTheScreen();
  });
});
