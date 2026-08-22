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
}
