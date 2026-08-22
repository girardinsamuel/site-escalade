import { CONTACT_EMAIL_TO } from "astro:env/server";

import { sendEmail } from "@/lib/email";
import { formatDateRange } from "@/lib/format";
import { buildWhatsAppLink } from "@/lib/whatsapp";

import type { CreateBookingPayload } from "./types";

interface SortieInfo {
  title: string;
  startDate: string;
  endDate?: string;
  location: string;
}

/** E-mail de confirmation au client + notification au moniteur, une fois le paiement confirmé (webhook Stripe). */
export async function sendBookingConfirmationEmails(
  payload: CreateBookingPayload,
  sortie: SortieInfo,
  amountTotal: number,
): Promise<void> {
  const participantsList = payload.participants
    .map((p) => `- ${p.firstName} ${p.lastName}${p.phone ? ` (${p.phone})` : ""}`)
    .join("\n");
  const dates = formatDateRange(sortie.startDate, sortie.endDate);

  await sendEmail({
    to: payload.bookerEmail,
    subject: `Confirmation de réservation — ${sortie.title}`,
    text: [
      `Bonjour ${payload.bookerName},`,
      "",
      `Votre réservation pour "${sortie.title}" est confirmée.`,
      `Date : ${dates}`,
      `Lieu : ${sortie.location}`,
      `Montant réglé : ${amountTotal} €`,
      "",
      "Participants :",
      participantsList,
      "",
      "À bientôt !",
    ].join("\n"),
  });

  if (CONTACT_EMAIL_TO) {
    const whatsappMessage = [
      `Bonjour ${payload.bookerName},`,
      "",
      `Je vous confirme bien votre réservation pour "${sortie.title}" (${dates}).`,
      "À bientôt !",
    ].join("\n");
    const whatsappLink = buildWhatsAppLink(payload.bookerPhone, whatsappMessage);

    await sendEmail({
      to: CONTACT_EMAIL_TO,
      subject: `Nouvelle réservation — ${sortie.title}`,
      text: [
        `${payload.bookerName} (${payload.bookerEmail}${payload.bookerPhone ? `, ${payload.bookerPhone}` : ""}) vient de réserver "${sortie.title}".`,
        `Date : ${dates}`,
        `Mode : ${payload.mode === "private" ? "Privatisation" : "Individuel"}`,
        `Participants (${payload.participants.length}) :`,
        participantsList,
        `Montant : ${amountTotal} €`,
        ...(whatsappLink ? ["", `Contacter sur WhatsApp : ${whatsappLink}`] : []),
      ].join("\n"),
    });
  }
}
