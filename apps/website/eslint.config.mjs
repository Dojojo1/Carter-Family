import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import shared from '@carter-family/config-eslint';

const config = [
  ...shared,
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/server/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@carter-family/database', '@carter-family/database/*'],
              message: 'La base ne s’utilise que depuis src/server.',
            },
            {
              group: ['@carter-family/discord-bot', '@carter-family/discord-bot/*'],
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
