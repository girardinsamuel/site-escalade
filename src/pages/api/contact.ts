import type { APIRoute } from "astro";

import { getContactProvider } from "@/lib/contact/provider";
import { hasErrors, validateContactForm, type ContactFieldErrors } from "@/lib/contact/validation";

// Seule route du site à tourner en fonction serverless (Vercel) plutôt
// qu'en statique — c'est la seule fonctionnalité qui exige réellement du
// serveur (voir décision astro.config.ts / README §"Rendu").
export const prerender = false;

/** Délai minimum entre l'affichage du formulaire et sa soumission — filtre les bots qui postent instantanément. */
const MIN_SUBMIT_DELAY_MS = 3000;

interface JsonResponseBody {
  success: boolean;
  errors?: ContactFieldErrors;
  message?: string;
}

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const wantsJson = request.headers.get("accept")?.includes("application/json") ?? false;

  function respond(status: number, body: JsonResponseBody): Response {
    if (wantsJson) {
      return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      });
    }
    return redirect(`/contact?status=${body.success ? "success" : "error"}`, 303);
  }

  // Honeypot : champ invisible que seuls les robots remplissent.
  const honeypot = String(formData.get("company") ?? "").trim();
  // Anti-spam par délai (posé côté client en JS — voir contact.astro). La page
  // reste statique : si le champ est absent (JS désactivé), on ne pénalise
  // pas l'utilisateur et on se repose uniquement sur le honeypot.
  const renderedAt = Number(formData.get("formRenderedAt") ?? 0);
  const submittedTooFast = renderedAt > 0 && Date.now() - renderedAt < MIN_SUBMIT_DELAY_MS;

  if (honeypot || submittedTooFast) {
    // On répond succès sans rien envoyer, pour ne pas indiquer au robot ce qui a été détecté.
    return respond(200, { success: true });
  }

  const data = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? "") || undefined,
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
    consent: formData.get("consent") === "on",
  };

  const errors = validateContactForm(data);
  if (hasErrors(errors)) {
    return respond(400, { success: false, errors });
  }

  try {
    await getContactProvider().send(data);
  } catch (error) {
    console.error("[contact] Échec d'envoi :", error);
    return respond(502, {
      success: false,
      message:
        "Une erreur est survenue lors de l'envoi. Merci de réessayer ou de m'écrire directement par e-mail.",
    });
  }

  return respond(200, { success: true });
};
