import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * Singleton — questions fréquentes. Le contenu est affiché à la fois sur la
 * page dédiée /faq et en fin de page d'accueil (voir FaqSection.astro).
 */
export default defineType({
  name: "faq",
  title: "FAQ",
  type: "document",
  icon: HelpCircleIcon,
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "localeString",
      initialValue: { fr: "Questions fréquentes" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "intro",
      title: "Introduction",
      description: "Texte court affiché sous le titre, sur la page /faq.",
      type: "localeText",
    }),
    defineField({
      name: "items",
      title: "Questions",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "faqItem",
          fields: [
            defineField({
              name: "question",
              title: "Question",
              type: "localeString",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "answer",
              title: "Réponse",
              type: "localeBlockContent",
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: { title: "question.fr" },
          },
        }),
      ],
      validation: (rule) => rule.min(1),
    }),
    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "title.fr" },
    prepare: ({ title }) => ({ title: title ?? "FAQ" }),
  },
});
