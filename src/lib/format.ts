/** Formatage centralisé des prix et dates — le CMS ne stocke que des nombres/ISO. */

const priceFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** 120 → "120 €" */
export function formatPrice(amount: number): string {
  return priceFormatter.format(amount);
}

/** 120 → "À partir de 120 €" */
export function formatPriceFrom(amount: number): string {
  return `À partir de ${formatPrice(amount)}`;
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const dayMonthFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
});

const shortDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** ISO date → "22/08/2026" */
export function formatDateShort(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

/** ISO date → "21 août 2026" */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** ISO date → "21 août 2026, 09:00" */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

/**
 * Formate une plage de dates pour une Sortie. Si startDate et endDate
 * tombent le même mois/année, condense l'affichage ("21 → 23 août 2026").
 */
export function formatDateRange(startIso: string, endIso?: string): string {
  if (!endIso) return formatDate(startIso);

  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return formatDate(startIso);

  const sameMonthYear =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (sameMonthYear) {
    return `${dayMonthFormatter.format(start).split(" ")[0]} → ${formatDate(endIso)}`;
  }

  return `${formatDate(startIso)} → ${formatDate(endIso)}`;
}

/** Plage de dates au format court, ex. "22/08/2026 → 24/08/2026" (ou date seule si un seul jour). */
export function formatDateRangeShort(startIso: string, endIso?: string): string {
  if (!endIso) return formatDateShort(startIso);

  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return formatDateShort(startIso);

  return `${formatDateShort(startIso)} → ${formatDateShort(endIso)}`;
}

/** (2, 4) → "2-4 pers." · (4, 4) → "4 pers." · (4, undefined) → "4 pers." */
export function formatGroupSize(min?: number, max?: number): string | null {
  if (min === undefined && max === undefined) return null;
  if (min !== undefined && max !== undefined && min !== max) return `${min}-${max} pers.`;
  return `${min ?? max} pers.`;
}

/** (2, 4) → "2J-4J" · (1, 1) → "1 jour" · (3, undefined) → "3J" */
export function formatDuration(minDays?: number, maxDays?: number): string | null {
  if (minDays === undefined && maxDays === undefined) return null;
  if (minDays !== undefined && maxDays !== undefined && minDays !== maxDays) return `${minDays}J-${maxDays}J`;
  const days = minDays ?? maxDays;
  return days === 1 ? "1 jour" : `${days}J`;
}
