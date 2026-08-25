import type { Locale } from "@/lib/i18n";

import type { SortieSummary, Difficulty, SortieStatus } from "./sanity/types";

/**
 * Le nombre de places restantes n'est jamais stocké côté CMS : il se calcule
 * ici à partir de `maxPlaces` et `registeredCount` (mis à jour manuellement
 * dans Sanity tant qu'aucun système de réservation externe n'est branché).
 */
export function getRemainingPlaces(
  sortie: Pick<SortieSummary, "maxPlaces" | "registeredCount">,
): number {
  return Math.max(0, sortie.maxPlaces - sortie.registeredCount);
}

export function isFull(sortie: Pick<SortieSummary, "maxPlaces" | "registeredCount">): boolean {
  return getRemainingPlaces(sortie) <= 0;
}

/** Nombre de jours couverts par la sortie (1 si pas de date de fin). */
export function getDaysCount(startDate: string, endDate?: string): number {
  if (!endDate) return 1;
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

/** 1 → "1 jour" · 3 → "3 jours" (badge de durée sur les cartes Sortie). */
export function formatDaysCount(days: number, locale: Locale = "fr"): string {
  if (locale === "en") return days === 1 ? "1 day" : `${days} days`;
  return days === 1 ? "1 jour" : `${days} jours`;
}

const REMAINING_UNIT: Record<Locale, (n: number) => string> = {
  fr: (n) => (n === 1 ? "place" : "places"),
  en: (n) => (n === 1 ? "spot" : "spots"),
};

const FULL_LABEL: Record<Locale, string> = { fr: "Complet", en: "Full" };

/**
 * Centralise le libellé "places restantes" affiché sur les cartes/détails
 * de sortie et dans le calendrier interactif. Avec `max`, ajoute le total
 * ("3 places restantes sur 6" / "3 of 6 spots left").
 */
export function formatRemainingPlaces(remaining: number, locale: Locale = "fr", max?: number): string {
  if (remaining <= 0) return FULL_LABEL[locale];
  const unit = REMAINING_UNIT[locale](remaining);
  if (locale === "en") {
    return max !== undefined ? `${remaining} of ${max} ${unit} left` : `${remaining} ${unit} left`;
  }
  const suffix = remaining === 1 ? "restante" : "restantes";
  return max !== undefined
    ? `${remaining} ${unit} ${suffix} sur ${max}`
    : `${remaining} ${unit} ${suffix}`;
}

const STATUS_LABELS: Record<Locale, Record<SortieStatus, string>> = {
  fr: { upcoming: "À venir", completed: "Terminée", cancelled: "Annulée" },
  en: { upcoming: "Upcoming", completed: "Past", cancelled: "Cancelled" },
};

/** Remplace l'ancien objet `STATUS_LABELS` (défaut "fr" pour compatibilité — voir README §18). */
export function getStatusLabel(status: SortieStatus, locale: Locale = "fr"): string {
  return STATUS_LABELS[locale][status];
}

const DIFFICULTY_LABELS: Record<Locale, Record<Difficulty, string>> = {
  fr: { beginner: "Débutant", confirmed: "Confirmé" },
  en: { beginner: "Beginner", confirmed: "Experienced" },
};

/** Remplace l'ancien objet `DIFFICULTY_LABELS` (défaut "fr" pour compatibilité — voir README §18). */
export function getDifficultyLabel(difficulty: Difficulty, locale: Locale = "fr"): string {
  return DIFFICULTY_LABELS[locale][difficulty];
}
