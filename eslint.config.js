import eslint from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

// ESLint keeps only the last no-restricted-syntax entry that matches a file,
// so an entry for a narrower set of files has to repeat this one.
const literalQueryKey = {
  selector:
    'CallExpression[callee.property.name="setQueryData"][arguments.0.type="ArrayExpression"]',
  message:
    'Pass the queryKey from the queryOptions() entry. A literal key accepts any value.',
}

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
    files: ['client/src/**/*.{ts,tsx}'],
    ignores: [
      'client/src/app/use-protected-image.ts',
      'client/src/features/tickets/EvidenceUploader.tsx',
    ],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          property: 'createObjectURL',
          message:
            'Load protected images with useProtectedImage(). It cancels the request and revokes the URL.',
        },
      ],
    },
  },
  {
    files: ['client/src/features/{assets,society,units,users}/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', literalQueryKey] },
  },
  {
    files: ['client/src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        literalQueryKey,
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
          selector:
            "JSXOpeningElement:matches([name.name='dialog'], :has(> JSXAttribute[name.name='role'][value.value=/^(alert)?dialog$/]))",
          message:
            'Render Modal or ConfirmDialog, which return focus when the dialog closes.',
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
