import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/styles/fonts';
import './globals.css';
import { brand } from '@/config/assets';

/**
 * Avant le premier affichage : cache le chargement de la gestion s'il a déjà été vu dans la session
 * ou si l'appareil demande moins d'animations (évite qu'il clignote au rechargement).
 */
const BOOT_CHECK = `try{if(sessionStorage.getItem('carter-gestion-boot')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.gBooted=''}catch(e){}`;

export const metadata: Metadata = {
  title: { default: `${brand.name} — ${brand.tagline}`, template: `%s — ${brand.name}` },
  description: `${brand.name} — ${brand.motto}. ${brand.tagline}.`,
  applicationName: brand.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#080808',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_CHECK }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
