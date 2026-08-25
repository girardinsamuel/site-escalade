import { TagIcon } from "@sanity/icons/Tag";
import { defineField, defineType } from "sanity";

/**
 * Une Activity représente une activité générale proposée (Escalade, Grande
 * voie / Trad, Via Ferrata...). Elle regroupe plusieurs Services et sert de
 * catégorie pour les Sorties.
 */
export default defineType({
  name: "activity",
  title: "Activité",
  type: "document",
  icon: TagIcon,
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "localeString",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      description: "Utilisé dans l'adresse /activites/... — généré à partir du titre français, partagé entre les deux langues.",
      options: { source: "title.fr", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortDescription",
      title: "Description courte",
      description: "Résumé affiché dans les listes et les cartes (1 à 2 phrases).",
      type: "localeText",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Description complète",
      description:
        "Texte affiché sur la page de l'activité. Si rédigé sous forme de liste à puces, cette liste est aussi reprise (avec des coches) dans la section \"Nos activités\" de l'accueil.",
      type: "localeBlockContent",
    }),
    defineField({
      name: "textureImage",
      title: "Photo de texture (fond, expérimental)",
      description:
        "Optionnel — une photo de la roche typique de cette activité (calcaire, grès, granit...), affichée en fond très atténué derrière le bandeau \"Nos activités\" de l'accueil. Sans effet ailleurs.",
      type: "imageWithAlt",
    }),
    defineField({
      name: "minPrice",
      title: "Prix à partir de (€)",
      description: "Nombre uniquement, sans le symbole € — le site l'ajoute automatiquement.",
      type: "number",
      validation: (rule) => rule.min(0),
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
      name: "order",
      title: "Ordre d'affichage",
      description: "Les activités sont triées par ordre croissant (0 en premier).",
      type: "number",
      initialValue: 0,
    }),
    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
    }),
  ],
  orderings: [
    {
      title: "Ordre d'affichage",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title.fr", media: "coverImage", subtitle: "shortDescription.fr" },
  },
});
