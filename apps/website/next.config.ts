import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  poweredByHeader: false,
  // Photos de la banque jusqu'à 20 Mo (ADR 0020), les autres jusqu'à 10 Mo : 25 Mo par envoi.
  experimental: {
    serverActions: { bodySizeLimit: '25mb' },
    // Pages préparées au survol (HoverPrefetch) : gardées 30 s, pour ne pas servir de vieux chiffres.
    staleTimes: { static: 30 },
  },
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
