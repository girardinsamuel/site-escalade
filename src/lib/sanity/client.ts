import { createClient } from "@sanity/client";
import {
  PUBLIC_SANITY_PROJECT_ID,
  PUBLIC_SANITY_DATASET,
  PUBLIC_SANITY_API_VERSION,
} from "astro:env/client";
import { SANITY_API_READ_TOKEN } from "astro:env/server";

/**
 * Client Sanity partagé (lecture seule), utilisé au build (SSG) pour
 * toutes les requêtes GROQ publiques du site. Le dataset étant privé
 * (voir README §"Réservations en ligne" — il contient des données de
 * réservation), `SANITY_API_READ_TOKEN` est requis.
 *
 * Le CDN Sanity (useCdn: true) accélère le build de production mais peut
 * retarder de quelques dizaines de secondes la prise en compte d'un contenu
 * tout juste publié. En dev local, on tape donc directement l'API pour voir
 * les changements immédiatement après publication (voir README §4).
 */
export const sanityClient = createClient({
  projectId: PUBLIC_SANITY_PROJECT_ID,
  dataset: PUBLIC_SANITY_DATASET,
  apiVersion: PUBLIC_SANITY_API_VERSION,
  token: SANITY_API_READ_TOKEN,
  useCdn: !import.meta.env.DEV,
  perspective: "published",
});
