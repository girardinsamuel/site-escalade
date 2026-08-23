import type { SortieFeedItem } from "./sanity/types";

/**
 * Génère le flux iCalendar (.ics) des sorties à venir, consommé par
 * src/pages/calendrier.ics.ts — pensé pour un abonnement personnel dans
 * Google Agenda / Proton Calendar (voir README §"Agenda personnel").
 *
 * Écrit à la main plutôt qu'avec une dépendance : le besoin (VCALENDAR +
 * quelques VEVENT avec ~6 propriétés) est trop simple pour la justifier —
 * même logique que src/lib/calendar.ts.
 */

const CRLF = "\r\n";
const FOLD_LIMIT = 75;

/** Échappe , ; \ et les retours à la ligne dans un champ TEXT (RFC 5545 §3.3.11). */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r\n|\n|\r/g, "\\n");
}

/** Replie une ligne de contenu à 75 octets, avec continuation indentée d'un espace (RFC 5545 §3.1). */
function foldIcsLine(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= FOLD_LIMIT) return line;

  const chunks: string[] = [];
  let start = 0;
  let limit = FOLD_LIMIT;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Ne coupe pas au milieu d'un caractère multi-octets (UTF-8).
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    chunks.push(new TextDecoder().decode(bytes.slice(start, end)));
    start = end;
    limit = FOLD_LIMIT - 1; // la continuation démarre par un espace, qui compte dans la limite
  }
  return chunks.join(CRLF + " ");
}

/** ISO 8601 → format iCalendar DATE-TIME UTC "YYYYMMDDTHHMMSSZ". */
function formatIcsDateTimeUtc(iso: string): string {
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

interface BuildFeedOptions {
  /** Astro.site — sert au domaine de l'UID et au lien de la description. */
  siteUrl: URL;
  /** Injectable pour les tests ; défaut new Date(). */
  now?: Date;
}

function buildSortieVEvent(sortie: SortieFeedItem, siteUrl: URL, now: Date): string {
  const start = new Date(sortie.startDate);
  const end = sortie.endDate ? new Date(sortie.endDate) : new Date(start.getTime() + 60 * 60 * 1000);
  const detailUrl = new URL(`/aventures/sortie/${sortie.slug}`, siteUrl).toString();

  const lines = [
    "BEGIN:VEVENT",
    `UID:${sortie._id}@${siteUrl.hostname}`,
    `DTSTAMP:${formatIcsDateTimeUtc(now.toISOString())}`,
    `DTSTART:${formatIcsDateTimeUtc(start.toISOString())}`,
    `DTEND:${formatIcsDateTimeUtc(end.toISOString())}`,
    `SUMMARY:${escapeIcsText(sortie.title)}`,
    `LOCATION:${escapeIcsText(sortie.location)}`,
    `DESCRIPTION:${escapeIcsText(`Détails et infos : ${detailUrl}`)}`,
    "END:VEVENT",
  ];

  return lines.map(foldIcsLine).join(CRLF);
}

/** Construit le flux VCALENDAR complet à partir des sorties à venir. */
export function buildSortiesIcsFeed(sorties: SortieFeedItem[], options: BuildFeedOptions): string {
  const { siteUrl, now = new Date() } = options;

  const header = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${siteUrl.hostname}//Sorties//FR`,
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Sorties à venir",
    "X-PUBLISHED-TTL:PT1H",
  ]
    .map(foldIcsLine)
    .join(CRLF);

  const events = sorties.map((sortie) => buildSortieVEvent(sortie, siteUrl, now)).join(CRLF);

  const footer = "END:VCALENDAR";

  return [header, events, footer].filter(Boolean).join(CRLF) + CRLF;
}
