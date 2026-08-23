/**
 * Jest module resolver.
 *
 * Wraps the React Native preset's resolver with one adjustment: for
 * `react-native-worklets`, the `.native.*` variants are skipped. Those entry points
 * bind to a TurboModule that does not exist under Jest, and importing them throws
 * before any test runs. This is the same fix the library ships in
 * `react-native-worklets/jest/resolver.js`, composed with React Native's resolver
 * rather than replacing it.
 */
const reactNativeResolver = require('@react-native/jest-preset/jest/resolver');

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
  const touchesWorklets =
    request.includes('react-native-worklets') || options.basedir.includes('react-native-worklets');

  if (!touchesWorklets) return reactNativeResolver(request, options);

  return reactNativeResolver(request, {
    ...options,
    extensions: options.extensions?.filter((extension) => !extension.includes('native')),
  });
};
