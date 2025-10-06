
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for .env files in web builds
config.resolver.platforms = ['web', 'native', 'ios', 'android'];

// Ensure environment variables are available in web builds
config.transformer = {
  ...config.transformer,
  minifierConfig: {
    ...config.transformer?.minifierConfig,
    keep_fnames: true,
  },
};

// Add server configuration to handle CORS for Replit
config.server = {
  ...config.server,
  cors: {
    origin: true, // Allow all origins in development
    credentials: true,
  },
};

module.exports = config;
