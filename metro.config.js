const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle the Shijra Sharif PDFs that ship with the app.
config.resolver.assetExts = [...new Set([...config.resolver.assetExts, 'pdf'])];

module.exports = config;
