import { CreditCardIcon } from "@sanity/icons/CreditCard";
import { defineField, defineType } from "sanity";

/**
 * Une Booking (réservation) est créée uniquement par l'API du site (jamais
 * depuis le Studio) lorsqu'un visiteur réserve une Sortie en ligne — voir
 * src/pages/api/bookings/create.ts et src/pages/api/stripe/webhook.ts.
 * Le Studio sert ici à consulter/suivre, pas à saisir : la plupart des
 * champs sont en lecture seule. Seul `status` reste modifiable, pour
 * refléter manuellement un remboursement ou une annulation décidés côté
 * Stripe.
 */
export default defineType({
  name: "booking",
  title: "Réservation",
  type: "document",
  icon: CreditCardIcon,
  fields: [
    defineField({
      name: "sortie",
      title: "Sortie",
      type: "reference",
      to: [{ type: "sortie" }],
      readOnly: true,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "mode",
      title: "Mode de réservation",
      type: "string",
      readOnly: true,
      options: {
        list: [
          { title: "Individuel / collectif", value: "individual" },
          { title: "Privatisation", value: "private" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bookerName",
      title: "Nom du réservant",
      type: "string",
      readOnly: true,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bookerEmail",
      title: "E-mail du réservant",
      type: "string",
      readOnly: true,
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "bookerPhone",
      title: "Téléphone du réservant",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "participants",
      title: "Participants",
      type: "array",
      readOnly: true,
      of: [
        {
          type: "object",
          name: "participant",
          fields: [
            defineField({ name: "firstName", title: "Prénom", type: "string", validation: (rule) => rule.required() }),
            defineField({ name: "lastName", title: "Nom", type: "string", validation: (rule) => rule.required() }),
            defineField({ name: "phone", title: "Téléphone", type: "string" }),
          ],
          preview: {
            select: { firstName: "firstName", lastName: "lastName" },
            prepare: ({ firstName, lastName }) => ({ title: `${firstName} ${lastName}` }),
          },
        },
      ],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "participantsCount",
      title: "Nombre de participants",
      description: "= participants.length, stocké pour l'incrément atomique des places de la sortie.",
      type: "number",
      readOnly: true,
      validation: (rule) => rule.required().min(1).integer(),
    }),
    defineField({
      name: "amountTotal",
      title: "Montant payé (€)",
      type: "number",
      readOnly: true,
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: "status",
      title: "Statut",
      description: "\"En attente\" = paiement démarré mais jamais terminé (à ignorer, sans suite). Les autres statuts peuvent être corrigés manuellement.",
      type: "string",
      options: {
        list: [
          { title: "En attente de paiement", value: "pending" },
          { title: "Payée", value: "paid" },
          { title: "Annulée", value: "cancelled" },
          { title: "Remboursée", value: "refunded" },
        ],
        layout: "radio",
      },
      initialValue: "pending",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "stripeCheckoutSessionId",
      title: "ID session Stripe Checkout",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "stripePaymentIntentId",
      title: "ID paiement Stripe",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "consentGiven",
      title: "Consentement RGPD donné",
      type: "boolean",
      readOnly: true,
      initialValue: false,
    }),
    defineField({
      name: "locale",
      title: "Langue du visiteur",
      description:
        "Langue consultée au moment de la réservation — détermine la langue de l'e-mail de confirmation et du message WhatsApp pré-rempli. Absent sur les réservations antérieures à cette fonctionnalité (traité comme \"Français\").",
      type: "string",
      readOnly: true,
      options: {
        list: [
          { title: "Français", value: "fr" },
          { title: "English", value: "en" },
        ],
      },
    }),
  ],
  orderings: [
    {
      title: "Plus récentes d'abord",
      name: "createdDesc",
      by: [{ field: "_createdAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      bookerName: "bookerName",
      sortieTitle: "sortie.title",
      participantsCount: "participantsCount",
      status: "status",
      amountTotal: "amountTotal",
    },
    prepare: ({ bookerName, sortieTitle, participantsCount, status, amountTotal }) => {
      const statusLabels: Record<string, string> = {
        pending: "En attente",
        paid: "Payée",
        cancelled: "Annulée",
        refunded: "Remboursée",
      };
      return {
        title: bookerName,
        subtitle: `${sortieTitle ?? "Sortie supprimée"} · ${participantsCount ?? 0} pers. · ${statusLabels[status] ?? status} · ${amountTotal ?? 0} €`,
      };
    },
  },
});
