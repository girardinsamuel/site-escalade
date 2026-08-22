/**
 * Génération d'une grille de mois (calendrier), sans dépendance externe.
 * Volontairement écrit à la main : le besoin est simple (grille 6 semaines,
 * semaine commençant le lundi) et une librairie de dates serait
 * disproportionnée pour ça — voir décision README.
 */

export interface CalendarDay {
  /** Date au format YYYY-MM-DD (comparable directement, sans souci de fuseau horaire). */
  iso: string;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Grille de 42 jours (6 semaines, lundi → dimanche) pour le mois donné,
 * incluant les jours du mois précédent/suivant nécessaires pour compléter
 * les semaines de début et de fin.
 */
export function getMonthGrid(year: number, month: number, today = new Date()): CalendarDay[] {
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7; // 0 = lundi
  const gridStart = new Date(year, month, 1 - firstWeekday);
  const todayIso = toIsoDate(today);

  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + i);
    const iso = toIsoDate(date);
    return {
      iso,
      dayOfMonth: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
      isToday: iso === todayIso,
    };
  });
}

/** Tous les jours (YYYY-MM-DD) couverts par une plage [startIso, endIso], bornes incluses. */
export function expandDateRange(startIso: string, endIso?: string): string[] {
  const start = new Date(startIso);
  const end = endIso ? new Date(endIso) : start;
  const days: string[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  while (cursor <= last) {
    days.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
}
