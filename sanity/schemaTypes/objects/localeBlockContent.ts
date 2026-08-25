import { defineField, defineType } from "sanity";

/**
 * Contenu riche (Portable Text, éventuellement avec images intercalées —
 * voir le champ `content` d'Article) traduit FR/EN — voir README §"Site
 * bilingue". Le type d'image est accepté partout même si la plupart des
 * usages (descriptions d'activité/prestation/sortie) ne s'en servent pas.
 */
export default defineType({
  name: "localeBlockContent",
  title: "Contenu riche (FR/EN)",
  type: "object",
  fields: [
    defineField({
      name: "fr",
      title: "Français",
      type: "array",
      of: [{ type: "block" }, { type: "imageWithAlt", title: "Image" }],
    }),
    defineField({
      name: "en",
      title: "English",
      type: "array",
      of: [{ type: "block" }, { type: "imageWithAlt", title: "Image" }],
    }),
  ],
});
