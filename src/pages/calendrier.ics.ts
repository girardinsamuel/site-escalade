import type { APIRoute } from "astro";
import { buildSortiesIcsFeed } from "@/lib/ics";
import { getUpcomingSortiesForFeed } from "@/lib/sanity/queries";

// Généré au build, comme robots.txt.ts — le site republie automatiquement à
// chaque publication de sortie (webhook Sanity → Vercel, voir README §12),
// donc ce flux reste aussi à jour que le reste du site sans avoir besoin de
// SSR (prerender = false), cohérent avec la philosophie "SSG par défaut"
// documentée en README §15.
export const GET: APIRoute = async ({ site }) => {
  const sorties = await getUpcomingSortiesForFeed();
  const body = buildSortiesIcsFeed(sorties, { siteUrl: site! });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
};
