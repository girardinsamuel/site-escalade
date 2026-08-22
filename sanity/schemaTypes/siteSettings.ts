import { CogIcon } from "@sanity/icons/Cog";
import { defineField, defineType } from "sanity";

/**
 * Singleton — paramètres globaux du site (coordonnées, réseaux sociaux, SEO
 * par défaut). Ces informations sont récupérées par le Header/Footer Astro.
 */
export default defineType({
  name: "siteSettings",
  title: "Paramètres du site",
  type: "document",
  icon: CogIcon,
  fields: [
    defineField({
      name: "siteName",
      title: "Nom du site",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "email",
      title: "Adresse e-mail de contact",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "phone",
      title: "Téléphone",
      type: "string",
    }),
    defineField({
      name: "instagram",
      title: "Lien Instagram",
      type: "url",
    }),
    defineField({
      name: "address",
      title: "Adresse",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "socialLinks",
      title: "Autres réseaux sociaux",
      type: "array",
      of: [
        {
          type: "object",
          name: "socialLink",
          fields: [
            defineField({
              name: "label",
              title: "Nom du réseau",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "url",
              title: "Lien",
              type: "url",
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: { title: "label", subtitle: "url" },
          },
        },
      ],
    }),
    defineField({
      name: "logo",
      title: "Logo",
      type: "imageWithAlt",
    }),
    defineField({
      name: "defaultSeo",
      title: "Référencement (SEO) par défaut",
      description: "Utilisé pour les pages qui ne définissent pas leur propre SEO.",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "siteName" },
    prepare: ({ title }) => ({ title: title ?? "Paramètres du site" }),
  },
});
