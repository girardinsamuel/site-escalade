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

export const STATUS_LABELS: Record<SortieStatus, string> = {
  upcoming: "À venir",
  completed: "Terminée",
  cancelled: "Annulée",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: "Débutant",
  confirmed: "Confirmé",
};
