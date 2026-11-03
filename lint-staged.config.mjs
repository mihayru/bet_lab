// Paths are quoted because the repo may live in a directory with spaces.
const quote = (files) => files.map((file) => `"${file}"`).join(' ');

export default {
  'app/**/*.{ts,tsx}': (files) => [
    `npm run lint:fix -w app -- ${quote(files)}`,
    `prettier --write ${quote(files)}`,
  ],
  'autotests/**/*.ts': (files) => [
    `npm run lint:fix -w autotests -- ${quote(files)}`,
    `prettier --write ${quote(files)}`,
  ],
  '*.{json,md,yml,yaml,css,mjs}': (files) => `prettier --write ${quote(files)}`,
};
