import type { Locale } from "@/lib/i18n";
import type { SanityImage } from "@/lib/sanity/types";

export interface BookingParticipant {
  firstName: string;
  lastName: string;
  phone?: string;
}

export type BookingMode = "individual" | "private";

export interface CreateBookingPayload {
  sortieId: string;
  mode: BookingMode;
  participants: BookingParticipant[];
  bookerName: string;
  bookerEmail: string;
  bookerPhone?: string;
  consentGiven: boolean;
  /** Langue du visiteur au moment de la réservation — voir README §18. */
  locale: Locale;
}

/** Sous-ensemble de la Sortie relu en direct (sans cache CDN) à la création d'une réservation. */
export interface SortieBookingSnapshot {
  _id: string;
  title: string;
  slug: string;
  status: "upcoming" | "completed" | "cancelled";
  bookingOpen: boolean;
  maxPlaces: number;
  registeredCount: number;
  individualPrice?: number;
  privateGroupPrice?: number;
  /** Utilisés uniquement pour enrichir le récapitulatif affiché sur la page Stripe Checkout. */
  startDate: string;
  endDate?: string;
  location: string;
  activityTitle?: string;
  coverImage?: SanityImage;
}
