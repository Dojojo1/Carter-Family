import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  poweredByHeader: false,
  // Badge de développement à droite : à gauche, il chevauchait le bas de la barre latérale de la gestion.
  devIndicators: { position: 'bottom-right' },
  // Anciennes pages de la gestion, réunies dans « Le conseil des Accès ».
  async redirects() {
    return ['/gestion/comptes', '/gestion/autorisations'].map((source) => ({
      source,
      destination: '/gestion/conseil',
      permanent: false,
    }));
  },
};

export default nextConfig;
