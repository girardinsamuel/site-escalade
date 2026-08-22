import { CONTACT_EMAIL_TO } from "astro:env/server";

import { sendEmail } from "@/lib/email";

import type { ContactFormData } from "./validation";

/**
 * Abstraction volontairement minimale : n'importe quel fournisseur peut
 * être branché en implémentant `send()`. Aucun fournisseur n'est imposé
 * par le cahier des charges — voir README §"Formulaire de contact".
 */
export interface ContactProvider {
  send(data: ContactFormData): Promise<void>;
}

/** Utilisé si CONTACT_EMAIL_TO n'est pas configurée — on ne sait pas où envoyer. */
const consoleProvider: ContactProvider = {
  async send(data) {
    console.info("[contact] Nouveau message (CONTACT_EMAIL_TO non configurée) :", {
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
    });
  },
};

function createEmailProvider(to: string): ContactProvider {
  return {
    async send(data) {
      await sendEmail({
        to,
        replyTo: data.email,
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
      });
    },
  };
}

export function getContactProvider(): ContactProvider {
  return CONTACT_EMAIL_TO ? createEmailProvider(CONTACT_EMAIL_TO) : consoleProvider;
}
