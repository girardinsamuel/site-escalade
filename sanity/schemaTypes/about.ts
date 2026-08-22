import { UserIcon } from "@sanity/icons/User";
import { defineField, defineType } from "sanity";

/**
 * Singleton — contenu de la page "Qui suis-je". Le layout reste codé en Astro.
 */
export default defineType({
  name: "about",
  title: "Qui suis-je",
  type: "document",
  icon: UserIcon,
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introduction",
      title: "Introduction",
      description: "Texte court affiché en tête de page.",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "portrait",
      title: "Portrait",
      type: "imageWithAlt",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "biography",
      title: "Biographie",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "engagementSyndical",
      title: "Engagement syndical",
      description: "Affiché dans une section à part sur la page \"Qui suis-je\" si renseigné.",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "qualifications",
      title: "Diplômes et qualifications",
      description: "Une ligne par diplôme/qualification (ex. \"Brevet d'État d'escalade\").",
      type: "array",
      of: [{ type: "string" }],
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
  preview: {
    select: { title: "title", media: "portrait" },
    prepare: ({ title, media }) => ({ title: title ?? "Qui suis-je", media }),
  },
});
