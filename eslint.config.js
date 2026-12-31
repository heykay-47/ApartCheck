import eslint from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['client/**/*.{ts,tsx}'],
    ...reactHooks.configs['recommended-latest'],
    plugins: { 'react-refresh': reactRefresh },
    rules: { 'react-refresh/only-export-components': 'warn' },
  },
  {
    files: ['client/src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.property.name=/^mutate(Async)?$/]',
          message:
            'Send through useAction(mutation).run and render an ActionButton, which owns the pending label, lock and announced error.',
        },
        {
          selector:
            "JSXElement[openingElement.name.name='form'] JSXOpeningElement[name.name='button']:not(:has(JSXAttribute[name.name='type'][value.value='button']))",
          message:
            'Submit forms with ActionButton. Other buttons in a form need type="button".',
        },
        {
          selector:
            "JSXOpeningElement[name.name='button'] MemberExpression[property.name=/^(run|isPending)$/]",
          message: 'Render an ActionButton for a button that sends an action.',
        },
        {
          selector: "Literal[value='loaded']",
          message:
            "Handle a read's 'loading' and 'failed' states by name. Its data is typed once both are handled.",
        },
      ],
    },
  },
  {
    files: ['client/src/**/*.{ts,tsx}'],
    ignores: [
      '**/*.test.tsx',
      'client/src/components/use-read.ts',
      // RouteGuard handles the session read for every page inside it.
      'client/src/features/auth/auth-api.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-query',
              importNames: [
                'useQuery',
                'useQueries',
                'useInfiniteQuery',
                'useSuspenseQuery',
                'useSuspenseQueries',
                'useSuspenseInfiniteQuery',
              ],
              message:
                'Read through useRead(), whose data is typed only after its failure is handled.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['client/e2e/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['@playwright/test', '@axe-core/playwright'].map((name) => ({
            name,
            message:
              'Import from ./support/fixtures.ts, which owns sign-in, dialog and audit readiness.',
          })),
        },
      ],
    },
  },
)
