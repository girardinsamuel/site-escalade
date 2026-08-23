import type { APIRoute } from "astro";
import { CALENDAR_FEED_SECRET } from "astro:env/server";
import { buildSortiesIcsFeed } from "@/lib/ics";
import { getPaidBookingParticipantsForFeed, getUpcomingSortiesForFeed } from "@/lib/sanity/queries";

// Route serveur (pas pré-rendue) : le contrôle du jeton `?key=` ne peut se
// faire qu'à la requête, pas au build. Sans CALENDAR_FEED_SECRET configuré,
// le flux reste public mais n'inclut jamais les participants (voir README
// §17) — comportement par défaut volontairement sans risque.
export const prerender = false;

export const GET: APIRoute = async ({ site, url }) => {
  const secret = CALENDAR_FEED_SECRET;

  // Secret configuré : le jeton est obligatoire, y compris pour le contenu
  // "public" (titre/lieu/dates) — un seul flux protégé plutôt que deux
  // versions à maintenir, plus simple à raisonner côté sécurité.
  if (secret && url.searchParams.get("key") !== secret) {
    return new Response("Forbidden", { status: 403 });
  }

  const authorized = Boolean(secret);

  const [sorties, bookings] = await Promise.all([
    getUpcomingSortiesForFeed(),
    authorized ? getPaidBookingParticipantsForFeed() : Promise.resolve(undefined),
  ]);

  const body = buildSortiesIcsFeed(sorties, { siteUrl: site!, bookings });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // Le flux authentifié contient des données personnelles : jamais mis
      // en cache par un intermédiaire (CDN, proxy...).
      "Cache-Control": authorized ? "private, no-store" : "public, max-age=1800",
    },
  });
};
