import { CONTACT_EMAIL_TO } from "astro:env/server";

import { sendEmail, sendTemplateEmail } from "@/lib/email";
import { formatDateRange, formatPrice } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/sanity/queries";
import { buildWhatsAppLink } from "@/lib/whatsapp";

import type { CreateBookingPayload } from "./types";

// Un template Resend par langue (Dashboard → Templates) — voir README §16.
// "booking-confirmation" existe déjà ; créer "booking-confirmation-en" avec
// le même jeu de variables pour activer la version anglaise. Tant qu'il
// n'existe pas côté Resend, l'envoi échoue et retombe automatiquement sur
// le template français (voir le try/catch plus bas) — jamais d'e-mail
// silencieusement perdu.
const TEMPLATE_ID_BY_LOCALE: Record<Locale, string> = {
  fr: "booking-confirmation",
  en: "booking-confirmation-en",
};

const WHATSAPP_CONFIRMATION_MESSAGE: Record<Locale, (bookerName: string, title: string, dates: string) => string> = {
  fr: (bookerName, title, dates) =>
    [
      `Bonjour ${bookerName},`,
      "",
      `Je vous confirme bien votre réservation pour "${title}" (${dates}).`,
      "À bientôt !",
    ].join("\n"),
  en: (bookerName, title, dates) =>
    [
      `Hi ${bookerName},`,
      "",
      `This confirms your booking for "${title}" (${dates}).`,
      "See you soon!",
    ].join("\n"),
};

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
  // (Dashboard → Templates → "booking-confirmation" / "booking-confirmation-en"),
  // hydraté avec les variables ci-dessous — voir README §"Réservations en ligne".
  const siteSettings = await getSiteSettings();
  const templateVariables = {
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
  };

  try {
    await sendTemplateEmail({
      to: payload.bookerEmail,
      templateId: TEMPLATE_ID_BY_LOCALE[payload.locale],
      variables: templateVariables,
    });
  } catch (error) {
    if (payload.locale === "fr") throw error;
    // Le template anglais n'existe pas encore (ou a échoué pour une autre
    // raison) : mieux vaut un e-mail en français que pas d'e-mail du tout.
    console.warn(
      `[booking-notifications] Échec de l'envoi via le template "${TEMPLATE_ID_BY_LOCALE.en}", repli sur "${TEMPLATE_ID_BY_LOCALE.fr}" :`,
      error,
    );
    await sendTemplateEmail({
      to: payload.bookerEmail,
      templateId: TEMPLATE_ID_BY_LOCALE.fr,
      variables: templateVariables,
    });
  }

  if (CONTACT_EMAIL_TO) {
    const whatsappMessage = WHATSAPP_CONFIRMATION_MESSAGE[payload.locale](payload.bookerName, sortie.title, dates);
    const whatsappLink = buildWhatsAppLink(payload.bookerPhone, whatsappMessage);

    await sendEmail({
      to: CONTACT_EMAIL_TO,
      subject: `Nouvelle réservation — ${sortie.title}`,
      text: [
        `${payload.bookerName} (${payload.bookerEmail}${payload.bookerPhone ? `, ${payload.bookerPhone}` : ""}) vient de réserver "${sortie.title}".`,
        `Date : ${dates}`,
        `Mode : ${payload.mode === "private" ? "Privatisation" : "Individuel"}`,
        `Langue du client : ${payload.locale === "en" ? "Anglais" : "Français"}`,
        `Participants (${payload.participants.length}) :`,
        participantsList,
        `Montant : ${amountTotal} €`,
        ...(whatsappLink ? ["", `Contacter sur WhatsApp : ${whatsappLink}`] : []),
      ].join("\n"),
    });
  }
}
