// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*'],
  },
  {
    // Maestro runs these scripts in its own JavaScript runtime with these globals.
    // Env variables a script reads are declared in a /* global */ comment at its top.
    files: ['maestro/scripts/**/*.js'],
    languageOptions: {
      globals: { http: 'readonly', json: 'readonly', output: 'writable', maestro: 'readonly' },
    },
  },
]);
