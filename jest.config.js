const path = require('path');

const expoPreset = require('jest-expo/jest-preset');

/**
 * `expo-modules-core` is a transitive dependency of `expo` and must not be installed
 * at the top level (expo-doctor flags it, and a duplicate copy breaks native
 * builds). jest-expo's setup requires it by bare specifier, so resolve it through
 * `expo` and map it explicitly instead.
 */
const expoModulesCore = path.dirname(
  require.resolve('expo-modules-core/package.json', {
    paths: [path.dirname(require.resolve('expo/package.json'))],
  }),
);

/**
 * Jest configuration.
 *
 * Built by extending the Expo preset explicitly rather than through `preset`, because
 * object-valued keys (`moduleNameMapper`, `transform`) are replaced wholesale by a
 * project config instead of merged — silently dropping React Native's own aliases.
 */

/** @type {import('jest').Config} */
module.exports = {
  ...expoPreset,

  resolver: '<rootDir>/jest.resolver.js',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],

  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/__tests__/support/'],

  moduleNameMapper: {
    ...expoPreset.moduleNameMapper,
    '^expo-modules-core$': expoModulesCore,
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@assets/(.*)$': '<rootDir>/assets/$1',
    // Jest resolves this package's ESM entry, which babel-jest does not transform
    // for `.mjs`; point it at the CommonJS build instead.
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },

  transformIgnorePatterns: [
    'node_modules/(?!(?:.pnpm/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-pdf-renderer|react-native-worklets|lucide-react-native|@tanstack/.*))',
  ],

  // Thresholds guard the layers where a silent regression would actually hurt: the
  // domain rules, the repositories and the reminder scheduler. The global floor is
  // deliberately modest, because most remaining lines are presentational.
  coverageThreshold: {
    // Note: files matched by a path-specific threshold are excluded from `global`.
    global: { statements: 30, branches: 25, functions: 30, lines: 30 },
    './src/data/models/': { statements: 85, branches: 70, functions: 75, lines: 85 },
    './src/data/repositories/': { statements: 85, branches: 70, functions: 85, lines: 85 },
    './src/notifications/scheduler.ts': { statements: 80, branches: 60, functions: 80, lines: 80 },
  },

  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    // Route files are thin compositions; the logic they call is covered directly.
    '!src/app/**',
    '!src/**/index.ts',
  ],
};
