const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for .env files in web builds
config.resolver.platforms = ['web', 'native', 'ios', 'android'];

module.exports = config;
