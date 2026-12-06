import type { NextConfig } from "next";

/**
 * Le site est entièrement statique : `next build` produit le dossier `out/`
 * (HTML, JS, images), servable par n'importe quel serveur web (Coolify/Caddy, Nginx, GitHub Pages…).
 *
 * GitHub Pages : le workflow définit GITHUB_PAGES=true, le site est alors servi sous /nom-du-depot.
 * Partout ailleurs (Coolify, VPS, local), il est servi à la racine du domaine.
 */
const isPages = process.env.GITHUB_PAGES === "true";
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
const basePath = isPages && repo && !repo.endsWith(".github.io") ? `/${repo}` : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
