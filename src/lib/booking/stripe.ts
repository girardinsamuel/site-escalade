import Stripe from "stripe";
import { STRIPE_SECRET_KEY } from "astro:env/server";

/**
 * Client Stripe — réservé aux routes API (création de Checkout Session,
 * vérification de signature de webhook). `STRIPE_SECRET_KEY` est
 * optionnelle au niveau du schéma d'env (le site doit pouvoir builder sans
 * Stripe configuré) mais requise pour utiliser ce module — voir
 * .env.example.
 */
export function getStripeClient(): Stripe {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY est manquante — voir .env.example pour activer les réservations en ligne.");
  }
  return new Stripe(STRIPE_SECRET_KEY);
}
