import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  poweredByHeader: false,
  // Badge de développement à droite : à gauche, il chevauchait le bas de la barre latérale de la gestion.
  devIndicators: { position: 'bottom-right' },
  // Ancienne page de la gestion, réunie dans « Le conseil des Accès ».
  async redirects() {
    return [
      { source: '/gestion/autorisations', destination: '/gestion/conseil', permanent: false },
    ];
  },
};

export default nextConfig;
