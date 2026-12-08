import shared from '@carter-family/config-eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const webFiles = ['apps/website/**/*.{ts,tsx}', 'apps/management/**/*.{ts,tsx}'];
const scopedNext = [...nextVitals, ...nextTypescript].map((config) => ({
  ...config,
  files: webFiles,
}));

export default [
  ...shared,
  ...scopedNext,
  {
    settings: { next: { rootDir: ['apps/website/', 'apps/management/'] } },
  },
  {
    files: webFiles,
    // Règle du Pages Router ; les applications utilisent uniquement l'App Router.
    rules: { '@next/next/no-html-link-for-pages': 'off' },
  },
];
