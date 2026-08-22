import { BasketIcon } from "@sanity/icons/Basket";
import { defineField, defineType } from "sanity";

/**
 * Une Service représente une prestation commerciale rattachée à une
 * Activity (ex. "Stage découverte falaise" pour l'activité "Escalade").
 * Les différentes durées possibles (2, 3, 4 jours...) se décrivent dans le
 * planning, sans créer un document par durée.
 */
export default defineType({
  name: "service",
  title: "Prestation",
  type: "document",
  icon: BasketIcon,
  fields: [
    defineField({
      name: "title",
      title: "Titre",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      description: "Utilisé dans l'adresse /prestations/... — généré à partir du titre.",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "activity",
      title: "Activité",
      description: "L'activité à laquelle cette prestation est rattachée.",
      type: "reference",
      to: [{ type: "activity" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortDescription",
      title: "Description courte",
      description: "Résumé affiché dans les listes et les cartes (1 à 2 phrases).",
      type: "text",
      rows: 2,
      validation: (rule) => rule.required().max(220),
    }),
    defineField({
      name: "description",
      title: "Description complète",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "location",
      title: "Lieu",
      description: 'Ex. "Falaise de Presles", "Massif de la Chartreuse"...',
      type: "string",
    }),
    defineField({
      name: "minIndividualPrice",
      title: "Prix individuel à partir de (€)",
      description: "Nombre uniquement, sans le symbole € — le site l'ajoute automatiquement.",
      type: "number",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "minGroupPrice",
      title: "Prix groupe à partir de (€)",
      description: "Prix par personne pour un groupe, si différent du tarif individuel.",
      type: "number",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "planning",
      title: "Déroulé / durées proposées",
      description:
        "Décrivez ici le déroulé et les différentes durées possibles (ex. 2, 3 ou 4 jours) sans créer une prestation par durée.",
      type: "array",
      of: [{ type: "block" }],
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
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "title", media: "coverImage", activity: "activity.title" },
    prepare: ({ title, media, activity }) => ({
      title,
      subtitle: activity ? `Activité : ${activity}` : "Aucune activité liée",
      media,
    }),
  },
});
