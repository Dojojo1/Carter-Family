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
              message: 'Le bot communique exclusivement avec API via api-client.',
            },
            {
              group: [
                '@carter-family/api',
                '@carter-family/api/*',
                '@carter-family/website',
                '@carter-family/website/*',
                '@carter-family/management',
                '@carter-family/management/*',
              ],
              message: 'Ne pas importer une application.',
            },
          ],
        },
      ],
    },
  },
];
