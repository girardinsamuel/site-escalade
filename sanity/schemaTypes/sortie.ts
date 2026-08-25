import { CalendarIcon } from "@sanity/icons/Calendar";
import { defineField, defineType } from "sanity";

/**
 * Une Sortie est une sortie programmée ou passée — le même objet dans les
 * deux cas, distingué par son statut. Elle appartient à une seule Activity.
 *
 * Le nombre de places restantes n'est jamais stocké : il se calcule côté
 * frontend (maxPlaces - registeredCount). registeredCount est mis à jour
 * manuellement ici tant qu'aucun système de réservation externe n'est branché.
 */
export default defineType({
  name: "sortie",
  title: "Sortie",
  type: "document",
  icon: CalendarIcon,
  groups: [
    { name: "content", title: "Contenu", default: true },
    { name: "planning", title: "Planning & places" },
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
      description: "Utilisé dans l'adresse /aventures/sortie/... — généré à partir du titre français, partagé entre les deux langues.",
      options: { source: "title.fr", maxLength: 96 },
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "status",
      title: "Statut",
      type: "string",
      group: "planning",
      options: {
        list: [
          { title: "À venir", value: "upcoming" },
          { title: "Terminée", value: "completed" },
          { title: "Annulée", value: "cancelled" },
        ],
        layout: "radio",
      },
      initialValue: "upcoming",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "activity",
      title: "Activité",
      type: "reference",
      to: [{ type: "activity" }],
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "difficulty",
      title: "Niveau",
      type: "string",
      group: "content",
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
      name: "startDate",
      title: "Date de début",
      type: "datetime",
      group: "planning",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "endDate",
      title: "Date de fin",
      description: "Facultatif — à renseigner pour les sorties sur plusieurs jours.",
      type: "datetime",
      group: "planning",
      validation: (rule) =>
        rule
          .min(rule.valueOfField("startDate"))
          .warning("La date de fin devrait être après la date de début."),
    }),
    defineField({
      name: "location",
      title: "Lieu",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "maxPlaces",
      title: "Nombre maximum de places",
      type: "number",
      group: "planning",
      validation: (rule) => rule.required().min(1).integer(),
    }),
    defineField({
      name: "registeredCount",
      title: "Nombre de places déjà prises",
      description:
        "Incrémenté automatiquement à chaque réservation payée en ligne. Peut aussi être ajusté manuellement (inscriptions prises par un autre canal).",
      type: "number",
      group: "planning",
      initialValue: 0,
      validation: (rule) => rule.min(0).integer(),
    }),
    defineField({
      name: "bookingOpen",
      title: "Ouvrir cette sortie à la réservation en ligne",
      description:
        "Tant que ce n'est pas coché, le site affiche \"Demander des infos\" (vers le contact) à la place du bouton de réservation, même si un tarif est renseigné ci-dessous.",
      type: "boolean",
      group: "planning",
      initialValue: false,
    }),
    defineField({
      name: "individualPrice",
      title: "Tarif individuel (€)",
      description: "Prix par personne pour une inscription individuelle/collective. Nombre seul, sans le symbole €.",
      type: "number",
      group: "planning",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "minParticipantsForConfirmed",
      title: "Seuil de départ assuré",
      description:
        "Nombre d'inscrits individuels à partir duquel la sortie est affichée comme \"Départ assuré\". Purement informatif : ne bloque pas les réservations en dessous du seuil.",
      type: "number",
      group: "planning",
      validation: (rule) => rule.min(1).integer(),
    }),
    defineField({
      name: "privateGroupPrice",
      title: "Tarif de privatisation (€, forfait groupe)",
      description:
        "Prix forfaitaire pour racheter toute la sortie (rachète toutes les places restantes d'un coup). Laisser vide pour ne pas proposer la privatisation sur cette sortie. Non proposée si des inscriptions individuelles existent déjà.",
      type: "number",
      group: "planning",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "shortDescription",
      title: "Description courte",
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
      name: "coverImage",
      title: "Image de couverture",
      type: "imageWithAlt",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      title: "Galerie photo",
      description: "Utile notamment une fois la sortie terminée, pour illustrer la page Aventures.",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      group: "content",
    }),
    defineField({
      name: "featured",
      title: "Mettre en avant",
      description:
        "Permet de sélectionner manuellement cette sortie sur la page d'accueil ou Aventures.",
      type: "boolean",
      group: "planning",
      initialValue: false,
    }),
    defineField({
      name: "seo",
      title: "Référencement (SEO)",
      type: "seo",
      group: "seo",
    }),
  ],
  orderings: [
    {
      title: "Date de début (plus proche d'abord)",
      name: "startDateAsc",
      by: [{ field: "startDate", direction: "asc" }],
    },
    {
      title: "Date de début (plus récente d'abord)",
      name: "startDateDesc",
      by: [{ field: "startDate", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      title: "title.fr",
      media: "coverImage",
      status: "status",
      startDate: "startDate",
    },
    prepare: ({ title, media, status, startDate }) => {
      const statusLabels: Record<string, string> = {
        upcoming: "À venir",
        completed: "Terminée",
        cancelled: "Annulée",
      };
      const date = startDate
        ? new Date(startDate).toLocaleDateString("fr-FR")
        : "date non renseignée";
      return {
        title,
        subtitle: `${statusLabels[status] ?? status} · ${date}`,
        media,
      };
    },
  },
});
