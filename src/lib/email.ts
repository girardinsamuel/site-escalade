import { RESEND_API_KEY } from "astro:env/server";

/**
 * Envoi d'e-mail générique via Resend (https://resend.com), partagé entre
 * le formulaire de contact et les réservations. Sans dépendance npm — un
 * simple appel REST (voir décision README §"Formulaire de contact").
 * Si `RESEND_API_KEY` n'est pas configurée, le message est simplement
 * journalisé côté serveur au lieu d'échouer — pratique en développement.
 */

export interface EmailMessage {
  to: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}

/** Envoi via un template créé dans le Dashboard Resend (Dashboard → Templates), hydraté avec `variables`. */
export interface TemplateEmailMessage {
  to: string | string[];
  templateId: string;
  variables: Record<string, string | number>;
  replyTo?: string;
}

async function postToResend(body: Record<string, unknown>, logFallback: unknown): Promise<void> {
  if (!RESEND_API_KEY) {
    console.info("[email] Aucun fournisseur configuré (RESEND_API_KEY manquante) :", logFallback);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Échec de l'envoi via Resend (${response.status})`);
  }
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  await postToResend(
    {
      from: "Site escalade <onboarding@resend.dev>",
      to: Array.isArray(message.to) ? message.to : [message.to],
      ...(message.replyTo && { reply_to: message.replyTo }),
      subject: message.subject,
      text: message.text,
    },
    message,
  );
}

export async function sendTemplateEmail(message: TemplateEmailMessage): Promise<void> {
  await postToResend(
    {
      from: "Site escalade <onboarding@resend.dev>",
      to: Array.isArray(message.to) ? message.to : [message.to],
      ...(message.replyTo && { reply_to: message.replyTo }),
      template: { id: message.templateId, variables: message.variables },
    },
    message,
  );
}
