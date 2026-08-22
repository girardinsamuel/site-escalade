/**
 * Navigation principale — structurelle, ne dépend pas du contenu Sanity.
 * Pas de lien "Accueil" : le logo (toujours visible dans le header) y renvoie déjà.
 */
export const NAV_LINKS = [
  { label: "Activités", href: "/activites" },
  { label: "Calendrier des sorties", href: "/calendrier" },
  { label: "Qui suis-je ?", href: "/qui-suis-je" },
  { label: "Aventures", href: "/aventures" },
] as const;
