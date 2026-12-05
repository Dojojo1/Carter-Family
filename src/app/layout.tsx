import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/fonts";
import "./globals.css";
import { brand } from "@/config/assets";

export const metadata: Metadata = {
  title: { default: `${brand.name} — ${brand.tagline}`, template: `%s — ${brand.name}` },
  description: `${brand.name} — ${brand.motto}. ${brand.tagline}.`,
  applicationName: brand.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
