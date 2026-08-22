import type { APIRoute } from "astro";

import { getServerSanityClient } from "@/lib/sanity/serverClient";
import { urlFor } from "@/lib/sanity/image";
import { getStripeClient } from "@/lib/booking/stripe";
import {
  computeBookingAmount,
  computeParticipantsCount,
  parseBookingPayload,
  validateBookingAgainstSortie,
  validateBookingFields,
} from "@/lib/booking/validation";
import { formatDateRangeShort } from "@/lib/format";
import type { SortieBookingSnapshot } from "@/lib/booking/types";

// Route serveur : crée la réservation (statut "pending") et la session de
// paiement Stripe. La confirmation définitive (statut "paid", incrément
// des places, e-mails) n'a lieu que dans le webhook Stripe — voir
// src/pages/api/stripe/webhook.ts. Cette route ne doit jamais, à elle
// seule, être considérée comme une confirmation de réservation.
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json(400, { error: "Requête invalide." });
  }

  const payload = parseBookingPayload(raw);
  if (!payload) return json(400, { error: "Requête invalide." });

  const fieldError = validateBookingFields(payload);
  if (fieldError) return json(400, { error: fieldError });

  const client = getServerSanityClient();

  const sortie = await client.fetch<SortieBookingSnapshot | null>(
    /* groq */ `*[_type == "sortie" && _id == $id][0]{
      _id, title, "slug": slug.current, status, bookingOpen, maxPlaces, registeredCount,
      individualPrice, privateGroupPrice, startDate, endDate, location,
      "activityTitle": activity->title,
      coverImage{ "asset": asset->{ _id, url, metadata { dimensions } }, alt, hotspot }
    }`,
    { id: payload.sortieId },
  );

  if (!sortie) return json(404, { error: "Sortie introuvable." });

  const sortieError = validateBookingAgainstSortie(payload, sortie);
  if (sortieError) return json(409, { error: sortieError });

  const amountTotal = computeBookingAmount(payload, sortie);
  const participantsCount = computeParticipantsCount(payload, sortie);

  if (amountTotal <= 0) return json(500, { error: "Montant invalide pour cette réservation." });

  const booking = await client.create({
    _type: "booking",
    sortie: { _type: "reference", _ref: sortie._id },
    mode: payload.mode,
    bookerName: payload.bookerName,
    bookerEmail: payload.bookerEmail,
    ...(payload.bookerPhone && { bookerPhone: payload.bookerPhone }),
    participants: payload.participants.map((p) => ({
      _type: "participant",
      _key: crypto.randomUUID(),
      firstName: p.firstName,
      lastName: p.lastName,
      ...(p.phone && { phone: p.phone }),
    })),
    participantsCount,
    amountTotal,
    status: "pending",
    consentGiven: payload.consentGiven,
  });

  const stripe = getStripeClient();
  // Dérivé de la requête (pas de `site` figé dans astro.config) pour que ça
  // fonctionne aussi bien en local (localhost) qu'en production.
  const baseUrl = new URL(request.url).origin + "/";

  // Récapitulatif affiché sous le nom du produit sur la page Stripe Checkout
  // (le panneau de gauche n'affiche sinon qu'un titre et un prix).
  const participantsNames = payload.participants.map((p) => `${p.firstName} ${p.lastName}`).join(", ");
  const description = [
    `Dates : ${formatDateRangeShort(sortie.startDate, sortie.endDate)}`,
    `Lieu : ${sortie.location}`,
    `Formule : ${
      payload.mode === "private"
        ? "Privatisation"
        : `${participantsCount} participant${participantsCount > 1 ? "s" : ""}`
    }`,
    `Participants : ${participantsNames}`,
  ].join("\n");

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: payload.bookerEmail,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(amountTotal * 100),
          product_data: {
            name: `${sortie.title}${payload.mode === "private" ? " — Privatisation" : ""}${sortie.activityTitle ? ` (${sortie.activityTitle})` : ""}`,
            description,
            ...(sortie.coverImage && { images: [urlFor(sortie.coverImage).width(800).url()] }),
          },
        },
      },
    ],
    metadata: { bookingId: booking._id, sortieId: sortie._id },
    success_url: `${baseUrl}reservation/confirmation?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}reservation/annulee`,
  });

  await client.patch(booking._id).set({ stripeCheckoutSessionId: session.id }).commit();

  if (!session.url) return json(500, { error: "Impossible de créer la session de paiement." });

  return json(200, { url: session.url });
};
