// @ts-check
import eslint from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    // Conditional skips (missing creds / plan / ALLOW_MUTATIONS) are intentional and carry a reason.
    rules: { ...playwright.configs['flat/recommended'].rules, 'playwright/no-skipped-test': 'off' },
  },
  {
    ignores: ['playwright-report/**', 'test-results/**', 'reports/**', '.auth/**'],
  },
);
