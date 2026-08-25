import { getRelativeLocaleUrl } from "astro:i18n";

import { t, type Locale } from "@/lib/i18n";

/**
 * Navigation principale — structurelle, ne dépend pas du contenu Sanity.
 * Pas de lien "Accueil" : le logo (toujours visible dans le header) y renvoie déjà.
 * Chemins préfixés par langue via `getRelativeLocaleUrl` (astro:i18n) —
 * français non préfixé, anglais sous `/en/...` (voir astro.config.ts).
 */
export function getNavLinks(locale: Locale) {
  const paths = ["/activites", "/calendrier", "/qui-suis-je", "/aventures", "/boite-a-outils"] as const;
  const labelKeys = [
    "nav.activites",
    "nav.calendrier",
    "nav.qui_suis_je",
    "nav.aventures",
    "nav.boite_a_outils",
  ] as const;

  return paths.map((path, i) => ({
    label: t(labelKeys[i], locale),
    href: getRelativeLocaleUrl(locale, path),
    /** Chemin "nu" (sans préfixe de langue) — pour comparer à l'URL courante (aria-current). */
    path,
  }));
}

/**
 * Libellés du footer (colonne "Liens") — plus descriptifs que ceux du header,
 * qui doit lui rester court. Un lien sans entrée ici garde son label du header.
 */
export function getFooterNavLabel(path: string, locale: Locale): string | undefined {
  const overrides: Partial<Record<string, string>> = {
    "/activites": t("footer.nav.activites", locale),
    "/aventures": t("footer.nav.aventures", locale),
  };
  return overrides[path];
}
