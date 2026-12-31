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
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.property.name="setQueryData"][arguments.0.type="ArrayExpression"]',
          message:
            'Pass the queryKey from the queryOptions() entry. A literal key accepts any value.',
        },
      ],
    },
  },
)
