import { HomeIcon } from "@sanity/icons/Home";
import { defineField, defineType } from "sanity";

/**
 * Singleton — contenu éditorial de la page d'accueil. Le layout (mise en
 * page, composants) reste entièrement codé côté Astro ; ce document ne
 * fournit que le contenu et les sélections mises en avant.
 */
export default defineType({
  name: "home",
  title: "Page d'accueil",
  type: "document",
  icon: HomeIcon,
  fields: [
    defineField({
      name: "heroTitle",
      title: "Titre principal",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "heroSubtitle",
      title: "Sous-titre",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "heroImage",
      title: "Image principale",
      type: "imageWithAlt",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introduction",
      title: "Texte d'introduction",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "featuredActivities",
      title: "Activités mises en avant",
      description: "Sélection manuelle des activités affichées sur l'accueil.",
      type: "array",
      of: [{ type: "reference", to: [{ type: "activity" }] }],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "featuredServices",
      title: "Prestations mises en avant",
      description: "Sélection manuelle des prestations affichées sur l'accueil.",
      type: "array",
      of: [{ type: "reference", to: [{ type: "service" }] }],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "featuredSorties",
      title: "Sorties mises en avant",
      description: "Sélection manuelle des sorties affichées sur l'accueil.",
      type: "array",
      of: [{ type: "reference", to: [{ type: "sortie" }] }],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "ctaLabel",
      title: "Texte du bouton d'appel à l'action",
      type: "string",
      initialValue: "Me contacter",
    }),
    defineField({
      name: "ctaHref",
      title: "Lien du bouton d'appel à l'action",
      type: "string",
      initialValue: "/contact",
    }),
    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "heroTitle", media: "heroImage" },
    prepare: ({ title, media }) => ({ title: title ?? "Page d'accueil", media }),
  },
});
