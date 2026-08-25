import type { APIRoute } from "astro";
import { VERCEL_DEPLOY_HOOK_URL, STRIPE_WEBHOOK_SECRET } from "astro:env/server";

import { sendBookingConfirmationEmails } from "@/lib/booking/notifications";
import { getStripeClient } from "@/lib/booking/stripe";
import type { CreateBookingPayload } from "@/lib/booking/types";
import { resolveLocale } from "@/lib/i18n";
import { getServerSanityClient } from "@/lib/sanity/serverClient";

// Source de vérité pour la confirmation d'une réservation : c'est ici (pas
// la page de succès Stripe, que l'utilisateur peut fermer avant redirection)
// que le paiement est acté — statut "paid", incrément atomique des places,
// e-mails, rebuild du site. Voir README §"Réservations en ligne".
export const prerender = false;

interface BookingDoc {
  _id: string;
  status: string;
  mode: CreateBookingPayload["mode"];
  bookerName: string;
  bookerEmail: string;
  bookerPhone?: string;
  amountTotal: number;
  participantsCount: number;
  participants: { firstName: string; lastName: string; phone?: string }[];
  sortie: { _ref: string };
  /** Absent sur les réservations créées avant l'ajout du champ — repli sur "fr". */
  locale?: string;
}

export const POST: APIRoute = async ({ request }) => {
  if (!STRIPE_WEBHOOK_SECRET) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET manquante.");
    return new Response("Webhook non configuré", { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  const stripe = getStripeClient();
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature ?? "", STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error("[stripe-webhook] Signature invalide :", error);
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return new Response(null, { status: 200 });
  }

  const session = event.data.object;
  const bookingId = session.metadata?.bookingId;
  if (!bookingId) {
    console.error("[stripe-webhook] checkout.session.completed sans bookingId en metadata.");
    return new Response(null, { status: 200 });
  }

  const client = getServerSanityClient();
  const booking = await client.fetch<BookingDoc | null>(
    /* groq */ `*[_type == "booking" && _id == $id][0]{
      _id, status, mode, bookerName, bookerEmail, bookerPhone, amountTotal,
      participantsCount, participants[]{firstName, lastName, phone}, sortie, locale
    }`,
    { id: bookingId },
  );

  if (!booking) {
    console.error(`[stripe-webhook] Réservation introuvable : ${bookingId}`);
    return new Response(null, { status: 200 });
  }

  // Idempotence : Stripe peut renvoyer le même événement plusieurs fois.
  if (booking.status === "paid") {
    return new Response(null, { status: 200 });
  }

  const sortie = await client.fetch<
    | {
        title: string;
        startDate: string;
        endDate?: string;
        location: string;
        activityTitle?: string;
        individualPrice?: number;
        privateGroupPrice?: number;
      }
    | null
  >(
    // Titres projetés en français uniquement (`.fr`) : voir la note
    // équivalente dans src/pages/api/bookings/create.ts.
    /* groq */ `*[_type == "sortie" && _id == $id][0]{
      "title": coalesce(title.fr, title), startDate, endDate, location,
      "activityTitle": coalesce(activity->title.fr, activity->title), individualPrice, privateGroupPrice
    }`,
    { id: booking.sortie._ref },
  );

  await Promise.all([
    client
      .patch(booking._id)
      .set({ status: "paid", stripePaymentIntentId: String(session.payment_intent ?? "") })
      .commit(),
    client.patch(booking.sortie._ref).inc({ registeredCount: booking.participantsCount }).commit(),
  ]);

  if (sortie) {
    const payload: CreateBookingPayload = {
      sortieId: booking.sortie._ref,
      mode: booking.mode,
      participants: booking.participants,
      bookerName: booking.bookerName,
      bookerEmail: booking.bookerEmail,
      bookerPhone: booking.bookerPhone,
      consentGiven: true,
      locale: resolveLocale(booking.locale),
    };
    try {
      await sendBookingConfirmationEmails(payload, sortie, booking.amountTotal, booking._id);
    } catch (error) {
      // On ne fait pas échouer le webhook pour un e-mail : la réservation est déjà actée.
      console.error("[stripe-webhook] Échec de l'envoi des e-mails :", error);
    }
  }

  if (VERCEL_DEPLOY_HOOK_URL) {
    try {
      await fetch(VERCEL_DEPLOY_HOOK_URL, { method: "POST" });
    } catch (error) {
      console.error("[stripe-webhook] Échec du déclenchement du rebuild Vercel :", error);
    }
  }

  return new Response(null, { status: 200 });
};
