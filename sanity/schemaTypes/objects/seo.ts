import { defineField, defineType } from "sanity";

/**
 * Objet SEO réutilisable, à inclure dans chaque type de contenu public
 * (activité, prestation, sortie, article, singletons...).
 */
export default defineType({
  name: "seo",
  title: "Référencement (SEO)",
  type: "object",
  fields: [
    defineField({
      name: "metaTitle",
      title: "Titre SEO",
      type: "localeString",
      description:
        "Titre affiché dans les résultats de recherche. Si vide, le titre de la page est utilisé.",
    }),
    defineField({
      name: "metaDescription",
      title: "Description SEO",
      type: "localeText",
      description:
        "Résumé affiché sous le titre dans les résultats de recherche (155 caractères environ).",
    }),
    defineField({
      name: "socialImage",
      title: "Image de partage (réseaux sociaux)",
      type: "image",
      description:
        "Utilisée pour l'aperçu Open Graph / Twitter. Si vide, l'image principale de la page est utilisée.",
      options: { hotspot: true },
    }),
  ],
  options: {
    collapsible: true,
    collapsed: true,
  },
});
