import { defineField, defineType } from "sanity";

/**
 * Chaîne courte traduite FR/EN — voir README §"Site bilingue". Le français
 * est toujours requis (langue par défaut du site) ; l'anglais est optionnel
 * (le site retombe sur le français tant qu'il n'est pas renseigné).
 */
export default defineType({
  name: "localeString",
  title: "Texte (FR/EN)",
  type: "object",
  fields: [
    defineField({ name: "fr", title: "Français", type: "string", validation: (rule) => rule.required() }),
    defineField({ name: "en", title: "English", type: "string" }),
  ],
  preview: { select: { title: "fr" } },
});
