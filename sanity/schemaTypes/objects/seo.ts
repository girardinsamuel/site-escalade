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
      type: "string",
      description:
        "Titre affiché dans les résultats de recherche. Si vide, le titre de la page est utilisé.",
      validation: (rule) =>
        rule.max(70).warning("Au-delà de 70 caractères, le titre sera tronqué dans Google."),
    }),
    defineField({
      name: "metaDescription",
      title: "Description SEO",
      type: "text",
      rows: 3,
      description:
        "Résumé affiché sous le titre dans les résultats de recherche (155 caractères environ).",
      validation: (rule) =>
        rule.max(160).warning("Au-delà de 160 caractères, la description sera tronquée."),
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
