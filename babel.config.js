module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module:react-native-dotenv',
      {
        moduleName: '@env',
        path: '.env',
        safe: false,
        allowUndefined: true,
      },
    ],
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json', '.node'],
        alias: {
          '@features': './src/features',
          '@components': './src/components',
          '@navigation': './src/navigation',
          '@store': './src/store',
          '@theme': './src/theme',
          '@api': './src/api',
          '@hooks': './src/hooks',
          '@utils': './src/utils',
          '@services': './src/services',
          '@config': './src/config',
        },
      },
    ],
    // react-native-reanimated/plugin MUST be listed last
    'react-native-reanimated/plugin',
  ],
};
