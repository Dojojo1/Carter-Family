import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import shared from '@carter-family/config-eslint';

const config = [
  ...shared,
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@carter-family/database', '@carter-family/database/*'],
              message: 'Les applications web passent par API ; aucun accès direct à la base.',
            },
            {
              group: [
                '@carter-family/api',
                '@carter-family/api/*',
                '@carter-family/discord-bot',
                '@carter-family/discord-bot/*',
                '@carter-family/management',
                '@carter-family/management/*',
              ],
              message: 'Les applications sont indépendantes.',
            },
          ],
        },
      ],
    },
  },
  {
    // Règle du Pages Router ; cette application utilise uniquement l'App Router.
    rules: { '@next/next/no-html-link-for-pages': 'off' },
  },
];
export default config;
