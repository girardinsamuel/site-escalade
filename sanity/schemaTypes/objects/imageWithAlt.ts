import { defineField, defineType } from "sanity";

/**
 * Image avec texte alternatif obligatoire — utilisée pour toutes les images
 * de contenu (couverture, galerie) afin de garantir l'accessibilité.
 */
export default defineType({
  name: "imageWithAlt",
  title: "Image",
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Texte alternatif",
      description: "Décrit l'image pour les lecteurs d'écran et le SEO. Obligatoire.",
      type: "string",
      validation: (rule) =>
        rule.required().error("Le texte alternatif est obligatoire pour l'accessibilité."),
    }),
  ],
});
