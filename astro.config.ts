import { defineConfig, envField } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

// Le site est déployé en SSG (build statique) — voir README §"Rendu". Les
// quelques routes qui exigent réellement du serveur (contact, réservations,
// webhook Stripe, /calendrier.ics avec jeton) sont marquées `prerender = false`
// pour tourner en fonction serverless Vercel ; tout le reste est pré-rendu au build.
export default defineConfig({
  // TODO : remplacer par le domaine perso le jour où il est branché (voir
  // README §11 Déploiement Vercel).
  site: "https://site-escalade-two.vercel.app",
  output: "static",
  adapter: vercel(),
  integrations: [
    react(),
    sitemap({
      // Ajoute les balises hreflang FR/EN dans sitemap-index.xml — les deux
      // locales sont déjà incluses sans ça (toutes les routes générées y
      // figurent), mais ce réglage indique explicitement à Google la
      // correspondance entre les deux versions de chaque page.
      i18n: {
        defaultLocale: "fr",
        locales: { fr: "fr", en: "en" },
      },
    }),
  ],
  // Français non préfixé (`/...`), anglais sous `/en/...` — voir README
  // §"Site bilingue". Ne gère que le PRÉFIXE d'URL ; les chaînes d'UI
  // (src/i18n/*.po) et le contenu Sanity ({fr, en} par champ) sont gérés
  // séparément, voir src/lib/i18n.ts.
  i18n: {
    locales: ["fr", "en"],
    defaultLocale: "fr",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  env: {
    schema: {
      PUBLIC_SANITY_PROJECT_ID: envField.string({ context: "client", access: "public" }),
      PUBLIC_SANITY_DATASET: envField.string({
        context: "client",
        access: "public",
        default: "production",
      }),
      PUBLIC_SANITY_API_VERSION: envField.string({
        context: "client",
        access: "public",
        default: "2025-01-01",
      }),
      // Requis : le dataset Sanity est privé (il contient des données de
      // réservation — noms/e-mails/téléphones) — voir README §"Réservations en ligne".
      SANITY_API_READ_TOKEN: envField.string({ context: "server", access: "secret" }),
      // Réservé aux routes API (src/pages/api/) — jamais importé ailleurs.
      SANITY_API_WRITE_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
      CONTACT_EMAIL_TO: envField.string({ context: "server", access: "secret", optional: true }),
      RESEND_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      // Réservation/paiement (optionnels — sans eux, le bouton "Réserver" ne s'active pas).
      STRIPE_SECRET_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      STRIPE_WEBHOOK_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
      VERCEL_DEPLOY_HOOK_URL: envField.string({ context: "server", access: "secret", optional: true }),
      // Jeton du flux /calendrier.ics (voir README §17) — sans lui, le flux
      // reste public mais sans les participants (données personnelles).
      CALENDAR_FEED_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
});
