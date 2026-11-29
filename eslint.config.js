const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*', 'coverage/*', 'node_modules/*'],
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'import/no-unresolved': 'off',
    },
  },
  {
    // Metro resolves static assets through `require`, and Jest mocks must be
    // registered with it — both are the supported idiom, not a style slip.
    files: [
      'jest.setup.ts',
      '**/*.test.ts',
      '**/*.test.tsx',
      'src/**/fixtures.ts',
      'src/components/**',
    ],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
