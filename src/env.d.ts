/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

// Fichiers .po importés en texte brut (voir src/lib/i18n.ts) — inlinés au
// build par Vite, pas de lecture fichier à l'exécution (évite les soucis de
// chemin une fois le code bundlé pour Vercel).
declare module "*.po?raw" {
  const content: string;
  export default content;
}
