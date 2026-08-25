import { resolveLocale, type Locale } from "@/lib/i18n";
import { getRemainingPlaces } from "@/lib/sortie";

import type { CreateBookingPayload, BookingParticipant, SortieBookingSnapshot } from "./types";

/**
 * Validation du formulaire de réservation — volontairement écrite à la
 * main, comme pour le formulaire de contact (voir src/lib/contact/validation.ts).
 * Messages localisés (voir README §18) : `payload.locale` porte la langue
 * du visiteur au moment de la soumission.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reconstruit un payload typé à partir du JSON brut envoyu par le client, ou `null` si la forme est invalide. */
export function parseBookingPayload(raw: unknown): CreateBookingPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;

  if (typeof body.sortieId !== "string" || !body.sortieId) return null;
  if (body.mode !== "individual" && body.mode !== "private") return null;
  if (!Array.isArray(body.participants)) return null;

  const participants: BookingParticipant[] = [];
  for (const p of body.participants) {
    if (!p || typeof p !== "object") return null;
    const participant = p as Record<string, unknown>;
    if (typeof participant.firstName !== "string" || typeof participant.lastName !== "string") return null;
    participants.push({
      firstName: participant.firstName,
      lastName: participant.lastName,
      phone: typeof participant.phone === "string" ? participant.phone : undefined,
    });
  }

  if (typeof body.bookerName !== "string" || typeof body.bookerEmail !== "string") return null;

  return {
    sortieId: body.sortieId,
    mode: body.mode,
    participants,
    bookerName: body.bookerName,
    bookerEmail: body.bookerEmail,
    bookerPhone: typeof body.bookerPhone === "string" ? body.bookerPhone : undefined,
    consentGiven: body.consentGiven === true,
    locale: resolveLocale(typeof body.locale === "string" ? body.locale : undefined),
  };
}

/** Best-effort : extrait `locale` d'un JSON brut qui a par ailleurs échoué à parser (message d'erreur générique uniquement). */
export function guessLocaleFromRaw(raw: unknown): Locale {
  if (raw && typeof raw === "object" && "locale" in raw) {
    return resolveLocale((raw as Record<string, unknown>).locale as string | undefined);
  }
  return "fr";
}

const FIELD_MESSAGES: Record<Locale, Record<string, string>> = {
  fr: {
    name: "Merci d'indiquer votre nom.",
    email: "Cette adresse e-mail ne semble pas valide.",
    noParticipant: "Merci d'indiquer au moins un participant.",
    participantNames: "Merci de renseigner le prénom et le nom de chaque participant.",
    consent: "Merci d'accepter que ces informations soient utilisées pour traiter votre réservation.",
  },
  en: {
    name: "Please provide your name.",
    email: "This e-mail address doesn't look valid.",
    noParticipant: "Please add at least one participant.",
    participantNames: "Please provide the first and last name of each participant.",
    consent: "Please agree that this information may be used to process your booking.",
  },
};

/** Validation de forme (champs requis, formats) — indépendante de l'état de la Sortie. */
export function validateBookingFields(payload: CreateBookingPayload): string | null {
  const m = FIELD_MESSAGES[payload.locale];
  if (!payload.bookerName.trim()) return m.name;
  if (!EMAIL_RE.test(payload.bookerEmail.trim())) return m.email;
  if (payload.participants.length < 1) return m.noParticipant;
  if (payload.participants.some((p) => !p.firstName.trim() || !p.lastName.trim())) {
    return m.participantNames;
  }
  if (!payload.consentGiven) return m.consent;
  return null;
}

/**
 * Règles métier — vérifiées contre un instantané de la Sortie relu sans
 * cache juste avant paiement (voir src/lib/sanity/serverClient.ts).
 * Renvoie un message d'erreur, ou `null` si la réservation est valide.
 */
export function validateBookingAgainstSortie(
  payload: CreateBookingPayload,
  sortie: SortieBookingSnapshot,
): string | null {
  const locale = payload.locale;

  if (sortie.status !== "upcoming") {
    return locale === "en" ? "This trip is no longer open for booking." : "Cette sortie n'est plus ouverte aux réservations.";
  }
  if (!sortie.bookingOpen) {
    return locale === "en"
      ? "Online booking is not open for this trip."
      : "La réservation en ligne n'est pas ouverte pour cette sortie.";
  }

  const remaining = getRemainingPlaces(sortie);
  if (remaining <= 0) {
    return locale === "en" ? "This trip is full." : "Cette sortie est complète.";
  }

  if (payload.mode === "individual") {
    if (sortie.individualPrice === undefined) {
      return locale === "en"
        ? "No individual rate is configured for this trip."
        : "Aucun tarif individuel n'est configuré pour cette sortie.";
    }
    if (payload.participants.length > remaining) {
      return locale === "en"
        ? `Only ${remaining} spot${remaining > 1 ? "s" : ""} left.`
        : `Il ne reste que ${remaining} place${remaining > 1 ? "s" : ""} disponible${remaining > 1 ? "s" : ""}.`;
    }
    return null;
  }

  // mode === "private"
  if (sortie.privateGroupPrice === undefined) {
    return locale === "en"
      ? "Private booking is not offered for this trip."
      : "La privatisation n'est pas proposée pour cette sortie.";
  }
  if (sortie.registeredCount > 0) {
    return locale === "en"
      ? "This trip already has individual bookings and can no longer be booked privately."
      : "Cette sortie a déjà des inscrits individuels et ne peut plus être privatisée.";
  }
  if (payload.participants.length > sortie.maxPlaces) {
    return locale === "en"
      ? `The group exceeds the maximum capacity (${sortie.maxPlaces} people).`
      : `Le groupe dépasse la capacité maximale (${sortie.maxPlaces} personnes).`;
  }
  return null;
}

/** Montant à facturer (€), selon le mode de réservation. */
export function computeBookingAmount(payload: CreateBookingPayload, sortie: SortieBookingSnapshot): number {
  if (payload.mode === "private") return sortie.privateGroupPrice ?? 0;
  return (sortie.individualPrice ?? 0) * payload.participants.length;
}

/** Nombre de places à créditer à la Sortie une fois le paiement confirmé. */
export function computeParticipantsCount(payload: CreateBookingPayload, sortie: SortieBookingSnapshot): number {
  if (payload.mode === "private") return getRemainingPlaces(sortie);
  return payload.participants.length;
}
