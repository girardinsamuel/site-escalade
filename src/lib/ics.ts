import type { BookingParticipantsFeedItem, FeedParticipant, SortieFeedItem } from "./sanity/types";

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

const SORTIE_TIMEZONE = "Europe/Paris";
const SORTIE_START_HOUR = 8;
const SORTIE_END_HOUR = 19;

/** Décalage (en minutes) entre l'heure locale d'un fuseau et l'UTC, à un instant donné. */
function getUtcOffsetMinutes(instant: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) === 24 ? 0 : Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return (asUtc - instant.getTime()) / 60_000;
}

/**
 * Instant UTC correspondant à une heure "murale" (hour:00) donnée à
 * Europe/Paris, le jour calendaire (à Paris) où tombe `reference` — tient
 * compte du changement d'heure été/hiver sans dépendance de dates.
 */
function parisWallClockOnSameDay(reference: Date, hour: number): Date {
  const dayParts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: SORTIE_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(reference)
      .map((part) => [part.type, part.value]),
  );
  const year = Number(dayParts.year);
  const month = Number(dayParts.month);
  const day = Number(dayParts.day);

  // Hypothèse initiale : l'heure murale visée, traitée comme si elle était
  // déjà en UTC — puis corrigée du décalage réel Europe/Paris à cet instant.
  const guess = new Date(Date.UTC(year, month - 1, day, hour, 0, 0));
  const offsetMinutes = getUtcOffsetMinutes(guess, SORTIE_TIMEZONE);
  return new Date(guess.getTime() - offsetMinutes * 60_000);
}

interface BuildFeedOptions {
  /** Astro.site — sert au domaine de l'UID et au lien de la description. */
  siteUrl: URL;
  /** Injectable pour les tests ; défaut new Date(). */
  now?: Date;
  /**
   * Participants des réservations payées (données personnelles) — à ne
   * fournir que pour une requête déjà authentifiée par jeton, voir
   * src/pages/calendrier.ics.ts. `undefined`/absent = flux public standard,
   * sans aucune info sur les participants.
   */
  bookings?: BookingParticipantsFeedItem[];
}

/** Regroupe les participants de toutes les réservations payées d'une sortie donnée. */
function participantsForSortie(sortieId: string, bookings: BookingParticipantsFeedItem[]): FeedParticipant[] {
  return bookings.filter((booking) => booking.sortieId === sortieId).flatMap((booking) => booking.participants);
}

function formatParticipantLine(participant: FeedParticipant): string {
  const name = `${participant.firstName} ${participant.lastName}`.trim();
  return participant.phone ? `- ${name} — ${participant.phone}` : `- ${name}`;
}

function buildSortieVEvent(sortie: SortieFeedItem, siteUrl: URL, now: Date, participants: FeedParticipant[]): string {
  // Horaires fixes plutôt que ceux (souvent arbitraires) stockés dans Sanity
  // — une sortie "commence" à 8h et "se termine" à 19h, heure de Paris,
  // quel que soit le jour (DST géré via Intl, pas de VTIMEZONE nécessaire
  // puisqu'on convertit directement en UTC).
  const start = parisWallClockOnSameDay(new Date(sortie.startDate), SORTIE_START_HOUR);
  const end = parisWallClockOnSameDay(new Date(sortie.endDate ?? sortie.startDate), SORTIE_END_HOUR);
  const detailUrl = new URL(`/aventures/sortie/${sortie.slug}`, siteUrl).toString();

  const descriptionParts = [`Détails et infos : ${detailUrl}`];
  if (participants.length > 0) {
    descriptionParts.push(
      "",
      `Participants (${participants.length}) :`,
      ...participants.map(formatParticipantLine),
    );
  }

  const lines = [
    "BEGIN:VEVENT",
    `UID:${sortie._id}@${siteUrl.hostname}`,
    `DTSTAMP:${formatIcsDateTimeUtc(now.toISOString())}`,
    `DTSTART:${formatIcsDateTimeUtc(start.toISOString())}`,
    `DTEND:${formatIcsDateTimeUtc(end.toISOString())}`,
    `SUMMARY:${escapeIcsText(sortie.title)}`,
    `LOCATION:${escapeIcsText(sortie.location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    "END:VEVENT",
  ];

  return lines.map(foldIcsLine).join(CRLF);
}

/** Construit le flux VCALENDAR complet à partir des sorties à venir. */
export function buildSortiesIcsFeed(sorties: SortieFeedItem[], options: BuildFeedOptions): string {
  const { siteUrl, now = new Date(), bookings = [] } = options;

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

  const events = sorties
    .map((sortie) => buildSortieVEvent(sortie, siteUrl, now, participantsForSortie(sortie._id, bookings)))
    .join(CRLF);

  const footer = "END:VCALENDAR";

  return [header, events, footer].filter(Boolean).join(CRLF) + CRLF;
}
