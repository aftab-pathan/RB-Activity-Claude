import '@testing-library/react-native/matchers';

// The native PDF view has no JS implementation under Jest.
jest.mock('react-native-pdf-renderer', () => require('react-native-pdf-renderer/dist/mock'));

// expo-notifications talks to native modules; tests assert on the calls, not the OS.
jest.mock('expo-notifications', () => ({
  __esModule: true,
  AndroidImportance: { HIGH: 6, DEFAULT: 5, LOW: 4 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(async () => 'notification-id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test]' })),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-asset', () => ({
  Asset: {
    fromModule: () => ({
      localUri: 'file:///mock/asset.pdf',
      uri: 'file:///mock/asset.pdf',
      downloadAsync: jest.fn(async () => undefined),
    }),
  },
}));

// Remote MediaSources (mediaCache.ts) "download" to this fake sandbox in tests —
// nothing touches the real filesystem or network. Mirrors the expo-file-system
// `Directory`/`File`/`Paths` class API (the SDK 57 API mediaCache.ts uses, not the
// deprecated functional one).
jest.mock('expo-file-system', () => {
  class MockNode {
    uri: string;
    exists = true;
    constructor(...uris: (string | MockNode)[]) {
      const parts = uris.map((part) =>
        typeof part === 'string' ? part : part.uri.replace('file:///mock-documents/', ''),
      );
      this.uri = `file:///mock-documents/${parts.join('/')}`;
    }
    create(): void {
      /* no-op */
    }
  }
  class MockDirectory extends MockNode {}
  class MockFile extends MockNode {
    // Always "not yet cached" in tests, so resolveMediaUri exercises the download path.
    override exists = false;
    static downloadFileAsync = jest.fn(async (_url: string, destination: MockNode) => destination);
  }
  return {
    Directory: MockDirectory,
    File: MockFile,
    Paths: { document: new MockDirectory('') },
  };
});

// Reanimated 4 ships its own Jest support through the Babel plugin, and the
// worklets `.native` entry points are excluded by `jest.resolver.js` — so no manual
// animation mock is needed here.
