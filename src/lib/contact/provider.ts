import { CONTACT_EMAIL_TO, RESEND_API_KEY } from "astro:env/server";

import type { ContactFormData } from "./validation";

/**
 * Abstraction volontairement minimale : n'importe quel fournisseur d'e-mail
 * transactionnel peut être branché en implémentant `send()`. Aucun
 * fournisseur n'est imposé par le cahier des charges — voir README
 * §"Formulaire de contact" pour brancher un vrai service en production.
 */
export interface ContactProvider {
  send(data: ContactFormData): Promise<void>;
}

/** Implémentation par défaut : écrit le message dans les logs serveur. */
const consoleProvider: ContactProvider = {
  async send(data) {
    console.info("[contact] Nouveau message (aucun fournisseur d'e-mail configuré) :", {
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
    });
  },
};

/** Implémentation Resend (https://resend.com) — appelée uniquement si RESEND_API_KEY est définie. */
function createResendProvider(apiKey: string, to: string): ContactProvider {
  return {
    async send(data) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Site escalade <onboarding@resend.dev>",
          to: [to],
          reply_to: data.email,
          subject: `[Contact site] ${data.subject}`,
          text: [
            `Nom : ${data.name}`,
            `E-mail : ${data.email}`,
            data.phone ? `Téléphone : ${data.phone}` : null,
            "",
            data.message,
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      });

      if (!response.ok) {
        throw new Error(`Échec de l'envoi via Resend (${response.status})`);
      }
    },
  };
}

export function getContactProvider(): ContactProvider {
  if (RESEND_API_KEY && CONTACT_EMAIL_TO) {
    return createResendProvider(RESEND_API_KEY, CONTACT_EMAIL_TO);
  }
  return consoleProvider;
}
