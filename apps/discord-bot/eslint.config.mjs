import shared from '@carter-family/config-eslint';

export default [
  ...shared,
  {
    files: ['**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@carter-family/database',
                '@carter-family/database/*',
                '@prisma/client',
                '@prisma/client/*',
              ],
              message: 'Le bot passe par l’API du site (src/services/api-client.ts).',
            },
            {
              group: ['@carter-family/website', '@carter-family/website/*'],
              message: 'Ne pas importer une application.',
            },
          ],
        },
      ],
    },
  },
];
