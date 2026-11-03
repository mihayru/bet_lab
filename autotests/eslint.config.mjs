import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

// Conventions from docs/conventions.md that a linter can enforce.
const NO_LOCATORS_IN_TESTS = [
  {
    selector: "CallExpression[callee.property.name='goto']",
    message: 'Navigate through page objects, not page.goto() in tests.',
  },
  {
    selector:
      'CallExpression[callee.property.name=/^(locator|getBy(TestId|Role|Text|Label|Placeholder|AltText|Title))$/]',
    message: 'Locators belong in page objects, not in tests.',
  },
  {
    selector: 'NewExpression',
    message: 'Tests get clients, services and pages from fixtures instead of `new`.',
  },
];

export default tseslint.config(
  { ignores: ['playwright-report/**', 'test-results/**', 'allure-*/**', 'node_modules/**'] },
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        { accessibility: 'explicit', overrides: { constructors: 'no-public' } },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'memberLike',
          modifiers: ['private'],
          format: ['camelCase'],
          leadingUnderscore: 'require',
        },
      ],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/expect-expect': [
        'error',
        { assertFunctionNames: ['expect'], assertFunctionPatterns: ['Should'] },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: '@playwright/test', message: 'Import test and expect from @fixtures.' }],
        },
      ],
      'no-restricted-syntax': ['error', ...NO_LOCATORS_IN_TESTS],
    },
  },
  {
    files: ['src/page-object/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.property.name=/^(first|last|nth)$/]',
          message: 'Do not pick list items by position; use .filter({ hasText }).',
        },
      ],
    },
  },
  {
    files: ['*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);
