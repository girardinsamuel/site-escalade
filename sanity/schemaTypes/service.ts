import { BasketIcon } from "@sanity/icons/Basket";
import { defineField, defineType } from "sanity";

/**
 * Une Service représente une prestation commerciale rattachée à une
 * Activity (ex. "Stage découverte falaise" pour l'activité "Escalade").
 * Les différentes durées possibles (2, 3, 4 jours...) se décrivent à la
 * fois de façon structurée (pour l'affichage en carte comparative — voir
 * groupe "Comparatif") et en texte libre dans le planning, sans créer un
 * document par durée.
 */
export default defineType({
  name: "service",
  title: "Prestation",
  type: "document",
  icon: BasketIcon,
  groups: [
    { name: "content", title: "Contenu", default: true },
    { name: "comparatif", title: "Comparatif (pictos)" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "localeString",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      description: "Utilisé dans l'adresse /prestations/... — généré à partir du titre français, partagé entre les deux langues.",
      options: { source: "title.fr", maxLength: 96 },
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "activity",
      title: "Activité",
      description: "L'activité à laquelle cette prestation est rattachée.",
      type: "reference",
      to: [{ type: "activity" }],
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortDescription",
      title: "Description courte",
      description: "Résumé affiché dans les listes et les cartes (1 à 2 phrases).",
      type: "localeText",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Description complète",
      type: "localeBlockContent",
      group: "content",
    }),
    defineField({
      name: "planning",
      title: "Déroulé (texte libre)",
      description: "Décrivez ici le déroulé jour par jour. Les durées proposées se renseignent ci-dessous, dans l'onglet Comparatif.",
      type: "localeBlockContent",
      group: "content",
    }),
    defineField({
      name: "coverImage",
      title: "Image de couverture",
      type: "imageWithAlt",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      title: "Galerie photo",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      group: "content",
    }),

    // ---- Comparatif : champs structurés affichés sous forme de pictos sur
    // la carte pleine largeur (lieux, niveau, effectif, prix, durée).
    defineField({
      name: "locations",
      title: "Lieux possibles",
      description: "Un ou plusieurs lieux où cette prestation peut se dérouler (ex. \"Presles\", \"Chartreuse\").",
      type: "array",
      of: [{ type: "string" }],
      group: "comparatif",
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "difficulty",
      title: "Niveau",
      type: "string",
      group: "comparatif",
      options: {
        list: [
          { title: "Débutant", value: "beginner" },
          { title: "Confirmé", value: "confirmed" },
        ],
        layout: "radio",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "minGroupSize",
      title: "Effectif minimum",
      description: "Nombre minimum de personnes.",
      type: "number",
      group: "comparatif",
      validation: (rule) => rule.min(1).integer(),
    }),
    defineField({
      name: "maxGroupSize",
      title: "Effectif maximum",
      description: "Nombre maximum de personnes.",
      type: "number",
      group: "comparatif",
      validation: (rule) =>
        rule
          .min(1)
          .integer()
          .min(rule.valueOfField("minGroupSize"))
          .warning("L'effectif maximum devrait être supérieur ou égal à l'effectif minimum."),
    }),
    defineField({
      name: "minDurationDays",
      title: "Durée minimum (jours)",
      description: "1 pour une prestation à la journée.",
      type: "number",
      group: "comparatif",
      validation: (rule) => rule.min(1).integer(),
    }),
    defineField({
      name: "maxDurationDays",
      title: "Durée maximum (jours)",
      description: "Laisser identique à la durée minimum si la prestation a une durée fixe.",
      type: "number",
      group: "comparatif",
      validation: (rule) =>
        rule
          .min(1)
          .integer()
          .min(rule.valueOfField("minDurationDays"))
          .warning("La durée maximum devrait être supérieure ou égale à la durée minimum."),
    }),
    defineField({
      name: "minIndividualPrice",
      title: "Prix individuel à partir de (€)",
      description: "Nombre uniquement, sans le symbole € — le site l'ajoute automatiquement.",
      type: "number",
      group: "comparatif",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "minGroupPrice",
      title: "Prix groupe à partir de (€)",
      description: "Prix par personne pour un groupe, si différent du tarif individuel.",
      type: "number",
      group: "comparatif",
      validation: (rule) => rule.min(0),
    }),

    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
      group: "seo",
    }),
  ],
  preview: {
    select: { title: "title.fr", media: "coverImage", activity: "activity.title.fr" },
    prepare: ({ title, media, activity }) => ({
      title,
      subtitle: activity ? `Activité : ${activity}` : "Aucune activité liée",
      media,
    }),
  },
});
