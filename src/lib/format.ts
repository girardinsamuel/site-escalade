/**
 * Formatage centralisé des prix et dates — le CMS ne stocke que des
 * nombres/ISO. Chaque fonction prend un `locale` optionnel (défaut "fr",
 * pour compatibilité avec les appels pas encore migrés) — voir README §18.
 */
import type { Locale } from "@/lib/i18n";

const INTL_LOCALE: Record<Locale, string> = { fr: "fr-FR", en: "en-US" };

const priceFormatters: Record<Locale, Intl.NumberFormat> = {
  fr: new Intl.NumberFormat(INTL_LOCALE.fr, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat(INTL_LOCALE.en, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
};

/** 120 → "120 €" */
export function formatPrice(amount: number, locale: Locale = "fr"): string {
  return priceFormatters[locale].format(amount);
}

const PRICE_FROM_PREFIX: Record<Locale, string> = { fr: "À partir de", en: "From" };

/** 120 → "À partir de 120 €" (fr) / "From €120" (en) */
export function formatPriceFrom(amount: number, locale: Locale = "fr"): string {
  return `${PRICE_FROM_PREFIX[locale]} ${formatPrice(amount, locale)}`;
}

const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat(INTL_LOCALE.fr, { day: "numeric", month: "long", year: "numeric" }),
  en: new Intl.DateTimeFormat(INTL_LOCALE.en, { day: "numeric", month: "long", year: "numeric" }),
};

const dateTimeFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat(INTL_LOCALE.fr, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }),
  en: new Intl.DateTimeFormat(INTL_LOCALE.en, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }),
};

const dayMonthFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat(INTL_LOCALE.fr, { day: "numeric", month: "long" }),
  en: new Intl.DateTimeFormat(INTL_LOCALE.en, { day: "numeric", month: "long" }),
};

const shortDateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat(INTL_LOCALE.fr, { day: "2-digit", month: "2-digit", year: "numeric" }),
  en: new Intl.DateTimeFormat(INTL_LOCALE.en, { day: "2-digit", month: "2-digit", year: "numeric" }),
};

/** ISO date → "22/08/2026" */
export function formatDateShort(iso: string, locale: Locale = "fr"): string {
  return shortDateFormatters[locale].format(new Date(iso));
}

/** ISO date → "21 août 2026" (fr) / "August 21, 2026" (en) */
export function formatDate(iso: string, locale: Locale = "fr"): string {
  return dateFormatters[locale].format(new Date(iso));
}

/** ISO date → "21 août 2026, 09:00" */
export function formatDateTime(iso: string, locale: Locale = "fr"): string {
  return dateTimeFormatters[locale].format(new Date(iso));
}

/**
 * Formate une plage de dates pour une Sortie. Si startDate et endDate
 * tombent le même mois/année, condense l'affichage ("21 → 23 août 2026").
 */
export function formatDateRange(startIso: string, endIso?: string, locale: Locale = "fr"): string {
  if (!endIso) return formatDate(startIso, locale);

  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return formatDate(startIso, locale);

  const sameMonthYear =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (sameMonthYear) {
    return `${dayMonthFormatters[locale].format(start).split(" ")[0]} → ${formatDate(endIso, locale)}`;
  }

  return `${formatDate(startIso, locale)} → ${formatDate(endIso, locale)}`;
}

/** Plage de dates au format court, ex. "22/08/2026 → 24/08/2026" (ou date seule si un seul jour). */
export function formatDateRangeShort(startIso: string, endIso?: string, locale: Locale = "fr"): string {
  if (!endIso) return formatDateShort(startIso, locale);

  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return formatDateShort(startIso, locale);

  return `${formatDateShort(startIso, locale)} → ${formatDateShort(endIso, locale)}`;
}

const GROUP_WORD: Record<Locale, string> = { fr: "pers.", en: "people" };

/** (2, 4) → "2-4 pers." · (4, 4) → "4 pers." · (4, undefined) → "4 pers." */
export function formatGroupSize(min?: number, max?: number, locale: Locale = "fr"): string | null {
  if (min === undefined && max === undefined) return null;
  const word = GROUP_WORD[locale];
  if (min !== undefined && max !== undefined && min !== max) return `${min}-${max} ${word}`;
  return `${min ?? max} ${word}`;
}

const DAY_ABBR: Record<Locale, string> = { fr: "J", en: "D" };
const ONE_DAY: Record<Locale, string> = { fr: "1 jour", en: "1 day" };

/** (2, 4) → "2J-4J" · (1, 1) → "1 jour" · (3, undefined) → "3J" */
export function formatDuration(minDays?: number, maxDays?: number, locale: Locale = "fr"): string | null {
  if (minDays === undefined && maxDays === undefined) return null;
  const abbr = DAY_ABBR[locale];
  if (minDays !== undefined && maxDays !== undefined && minDays !== maxDays) return `${minDays}${abbr}-${maxDays}${abbr}`;
  const days = minDays ?? maxDays;
  return days === 1 ? ONE_DAY[locale] : `${days}${abbr}`;
}
