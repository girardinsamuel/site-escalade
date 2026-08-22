import type { APIRoute } from "astro";

// Généré au build à partir de `site` (astro.config.ts) pour rester cohérent
// avec l'URL réellement déployée, plutôt qu'un fichier statique figé.
export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = new URL("sitemap-index.xml", site).toString();

  const body = `User-agent: *
Allow: /

Sitemap: ${sitemapUrl}
`;

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
