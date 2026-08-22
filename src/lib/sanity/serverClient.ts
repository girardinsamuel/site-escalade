import { createClient } from "@sanity/client";
import { PUBLIC_SANITY_API_VERSION, PUBLIC_SANITY_DATASET, PUBLIC_SANITY_PROJECT_ID } from "astro:env/client";
import { SANITY_API_WRITE_TOKEN } from "astro:env/server";

/**
 * Client Sanity avec droits d'écriture — réservé aux routes API
 * (`src/pages/api/`) qui créent/modifient des documents (réservations,
 * incrément des places). Ne JAMAIS importer ce module depuis une page ou
 * un composant : `SANITY_API_WRITE_TOKEN` ne doit jamais atteindre le
 * bundle client. `useCdn: false` — on veut toujours l'état le plus
 * récent (pas le cache CDN) pour vérifier les places disponibles.
 */
export function getServerSanityClient() {
  if (!SANITY_API_WRITE_TOKEN) {
    throw new Error(
      "SANITY_API_WRITE_TOKEN est manquant — nécessaire pour créer des réservations (voir .env.example).",
    );
  }

  return createClient({
    projectId: PUBLIC_SANITY_PROJECT_ID,
    dataset: PUBLIC_SANITY_DATASET,
    apiVersion: PUBLIC_SANITY_API_VERSION,
    token: SANITY_API_WRITE_TOKEN,
    useCdn: false,
    perspective: "published",
  });
}
