import { CONTACT_EMAIL_TO } from "astro:env/server";

import { sendEmail, sendTemplateEmail } from "@/lib/email";
import { formatDateRange, formatPrice } from "@/lib/format";
import { getSiteSettings } from "@/lib/sanity/queries";
import { buildWhatsAppLink } from "@/lib/whatsapp";

import type { CreateBookingPayload } from "./types";

interface SortieInfo {
  title: string;
  startDate: string;
  endDate?: string;
  location: string;
  /** Titre de l'Activité parente (ex. "Grande voie") — distinct du titre de la Sortie elle-même. */
  activityTitle?: string;
  individualPrice?: number;
  privateGroupPrice?: number;
}

/** E-mail de confirmation au client + notification au moniteur, une fois le paiement confirmé (webhook Stripe). */
export async function sendBookingConfirmationEmails(
  payload: CreateBookingPayload,
  sortie: SortieInfo,
  amountTotal: number,
  bookingId: string,
): Promise<void> {
  const participantsList = payload.participants
    .map((p) => `- ${p.firstName} ${p.lastName}${p.phone ? ` (${p.phone})` : ""}`)
    .join("\n");
  const dates = formatDateRange(sortie.startDate, sortie.endDate);

  // Prix "unitaire" affiché : le tarif de privatisation (forfait groupe) en
  // mode privé, le tarif individuel sinon — distinct de `total_price`
  // (= amountTotal, ce qui a été effectivement payé pour cette réservation).
  const unitPrice = payload.mode === "private" ? sortie.privateGroupPrice : sortie.individualPrice;

  // E-mail de confirmation client : template Resend créé dans le Dashboard
  // (Dashboard → Templates → "booking-confirmation"), hydraté avec les
  // variables ci-dessous — voir README §"Réservations en ligne".
  const siteSettings = await getSiteSettings();
  await sendTemplateEmail({
    to: payload.bookerEmail,
    templateId: "booking-confirmation",
    variables: {
      first_name: payload.bookerName.split(" ")[0] || payload.bookerName,
      activity_title: sortie.title,
      activity_name: sortie.activityTitle ?? sortie.title,
      activity_location: sortie.location,
      activity_period: dates,
      activity_participants: payload.participants.map((p) => `${p.firstName} ${p.lastName}`).join(", "),
      activity_price: formatPrice(unitPrice ?? amountTotal),
      total_price: formatPrice(amountTotal),
      booking_reference: bookingId,
      company_name: siteSettings?.siteName ?? "",
      company_address: siteSettings?.address ?? "",
      guide_name: siteSettings?.siteName ?? "",
      guide_phone: siteSettings?.phone ?? "",
    },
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
