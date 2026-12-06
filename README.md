# Carter Family — site vitrine

Next.js (App Router), React 19, Tailwind CSS v4, Motion.

## Publier sur GitHub Pages (automatique)
1. Poussez ce dossier sur GitHub (branche `main`).
2. Sur GitHub : **Settings → Pages → Source : GitHub Actions**.
3. À chaque `push`, le site est compilé et publié. L'adresse s'affiche dans l'onglet **Actions**.

## En local / VPS
```bash
npm install
npm run dev      # développement
npm run build    # produit le dossier out/ (site statique)
npm start        # sert out/ sur http://localhost:3000
```

Les photos sont dans `public/images/carter/` ; contenus et choix graphiques dans `src/config/`. Direction artistique : `DESIGN.md`.

## Coolify / VPS
Le site est statique : `npm run build` produit `out/`. Avec Coolify (Railpack ou Nixpacks), le build détecte l'export statique et le sert via Caddy sur le port 80. Avec Nginx, pointez `root` vers le dossier `out/`.
