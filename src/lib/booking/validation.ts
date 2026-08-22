import { getRemainingPlaces } from "@/lib/sortie";

import type { CreateBookingPayload, BookingParticipant, SortieBookingSnapshot } from "./types";

/**
 * Validation du formulaire de réservation — volontairement écrite à la
 * main, comme pour le formulaire de contact (voir src/lib/contact/validation.ts).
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
  };
}

/** Validation de forme (champs requis, formats) — indépendante de l'état de la Sortie. */
export function validateBookingFields(payload: CreateBookingPayload): string | null {
  if (!payload.bookerName.trim()) return "Merci d'indiquer votre nom.";
  if (!EMAIL_RE.test(payload.bookerEmail.trim())) return "Cette adresse e-mail ne semble pas valide.";
  if (payload.participants.length < 1) return "Merci d'indiquer au moins un participant.";
  if (payload.participants.some((p) => !p.firstName.trim() || !p.lastName.trim())) {
    return "Merci de renseigner le prénom et le nom de chaque participant.";
  }
  if (!payload.consentGiven) return "Merci d'accepter que ces informations soient utilisées pour traiter votre réservation.";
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
  if (sortie.status !== "upcoming") return "Cette sortie n'est plus ouverte aux réservations.";
  if (!sortie.bookingOpen) return "La réservation en ligne n'est pas ouverte pour cette sortie.";

  const remaining = getRemainingPlaces(sortie);
  if (remaining <= 0) return "Cette sortie est complète.";

  if (payload.mode === "individual") {
    if (sortie.individualPrice === undefined) return "Aucun tarif individuel n'est configuré pour cette sortie.";
    if (payload.participants.length > remaining) {
      return `Il ne reste que ${remaining} place${remaining > 1 ? "s" : ""} disponible${remaining > 1 ? "s" : ""}.`;
    }
    return null;
  }

  // mode === "private"
  if (sortie.privateGroupPrice === undefined) return "La privatisation n'est pas proposée pour cette sortie.";
  if (sortie.registeredCount > 0) {
    return "Cette sortie a déjà des inscrits individuels et ne peut plus être privatisée.";
  }
  if (payload.participants.length > sortie.maxPlaces) {
    return `Le groupe dépasse la capacité maximale (${sortie.maxPlaces} personnes).`;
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
