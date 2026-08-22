import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { defineField, defineType } from "sanity";

/**
 * Un Article est un contenu éditorial indépendant (récit, conseil,
 * actualité...), distinct d'une Sortie. Affiché dans /aventures et sur sa
 * propre page /aventures/article/[slug].
 */
export default defineType({
  name: "article",
  title: "Article",
  type: "document",
  icon: DocumentTextIcon,
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      description: "Utilisé dans l'adresse /aventures/article/... — généré à partir du titre.",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "publishedAt",
      title: "Date de publication",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "excerpt",
      title: "Chapô (résumé court)",
      description: "Affiché dans les listes et cartes d'articles.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required().max(220),
    }),
    defineField({
      name: "content",
      title: "Contenu",
      type: "array",
      of: [
        { type: "block" },
        {
          type: "imageWithAlt",
          title: "Image",
        },
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "coverImage",
      title: "Image de couverture",
      type: "imageWithAlt",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      title: "Galerie photo",
      type: "array",
      of: [{ type: "imageWithAlt" }],
    }),
    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
    }),
  ],
  orderings: [
    {
      title: "Date de publication (plus récente d'abord)",
      name: "publishedAtDesc",
      by: [{ field: "publishedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "title", media: "coverImage", publishedAt: "publishedAt" },
    prepare: ({ title, media, publishedAt }) => ({
      title,
      subtitle: publishedAt ? new Date(publishedAt).toLocaleDateString("fr-FR") : "Non publié",
      media,
    }),
  },
});
