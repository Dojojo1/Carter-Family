import type { NextConfig } from "next";

/**
 * Déploiement GitHub Pages : le workflow définit GITHUB_PAGES=true.
 * Le site est alors exporté en fichiers statiques (dossier `out/`) et servi sous /nom-du-depot.
 * Sur un VPS ou en local, rien ne change : `next build` + `next start`.
 */
const isPages = process.env.GITHUB_PAGES === "true";
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
// Un dépôt « compte.github.io » est servi à la racine ; un autre dépôt, sous /nom-du-depot.
const basePath = isPages && repo && !repo.endsWith(".github.io") ? `/${repo}` : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isPages
    ? {
        output: "export" as const,
        basePath,
        assetPrefix: basePath || undefined,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
