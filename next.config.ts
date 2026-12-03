import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export statique : `next build` produit un dossier `out/` de fichiers HTML/CSS/JS,
  // servi tel quel par Vercel. Pas de serveur Node en production.
  output: "export",

  // `cacheComponents` et `partialPrefetching` (activés par défaut par create-next-app)
  // ne sont pas compatibles avec l'export statique : on ne les active pas.

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
