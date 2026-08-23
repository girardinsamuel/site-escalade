/**
 * Navigation principale — structurelle, ne dépend pas du contenu Sanity.
 * Pas de lien "Accueil" : le logo (toujours visible dans le header) y renvoie déjà.
 */
export const NAV_LINKS = [
  { label: "Activités", href: "/activites" },
  { label: "Calendrier des sorties", href: "/calendrier" },
  { label: "Qui suis-je ?", href: "/qui-suis-je" },
  { label: "Aventures", href: "/aventures" },
  { label: "Boîte à outils", href: "/boite-a-outils" },
] as const;

/**
 * Libellés du footer (colonne "Liens") — plus descriptifs que ceux du header,
 * qui doit lui rester court. Un lien sans entrée ici garde son label NAV_LINKS.
 */
export const FOOTER_NAV_LABELS: Partial<Record<string, string>> = {
  "/activites": "Activités proposées",
  "/aventures": "Dernières aventures",
};
