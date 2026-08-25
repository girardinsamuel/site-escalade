import { defineField, defineType } from "sanity";

/** Texte long (paragraphe simple) traduit FR/EN — voir README §"Site bilingue". */
export default defineType({
  name: "localeText",
  title: "Texte long (FR/EN)",
  type: "object",
  fields: [
    defineField({
      name: "fr",
      title: "Français",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "en", title: "English", type: "text", rows: 3 }),
  ],
  preview: { select: { title: "fr" } },
});
