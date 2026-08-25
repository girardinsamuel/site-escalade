import type { Locale } from "@/lib/i18n";

/**
 * Liens "click-to-chat" WhatsApp (wa.me) — aucune API, aucune dépendance :
 * un simple lien ouvrant une conversation avec un message pré-rempli.
 */

const WHATSAPP_NUMBER = "33752673234";

/** Lien vers la conversation WhatsApp du moniteur (bouton "Me contacter"). */
export function getWhatsAppUrl(message?: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

/**
 * Message pré-rempli pour une demande d'infos sur une activité/sortie donnée.
 * Version anglaise générée automatiquement (voir README §18) — à corriger
 * directement ici au besoin.
 */
export function buildActivityInquiryMessage(title: string, locale: Locale = "fr"): string {
  if (locale === "en") {
    return `Hi, I'm interested in "${title}" — could you tell me more about it?`;
  }
  return `Bonjour, je suis intéressé·e par "${title}", pourriez-vous m'en dire plus ?`;
}

/**
 * Lien "click-to-chat" vers un numéro de client (ex. notification de
 * réservation au moniteur). wa.me exige un numéro complet au format
 * international, sans espaces ni "+" ni parenthèses (ex. "33612345678").
 * On tente une normalisation best-effort pour les numéros français
 * (format le plus courant ici) ; si le numéro ne peut pas être normalisé
 * avec confiance, on renonce au lien plutôt que de produire une URL
 * cassée — le numéro reste de toute façon visible en clair dans le texte
 * de l'e-mail.
 */
function normalizePhoneToWhatsAppDigits(raw: string): string | null {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (hasPlus) {
    // Déjà au format international, ex. "+33 6 12 34 56 78" -> "33612345678".
    return digits.length >= 8 ? digits : null;
  }
  if (digits.length === 10 && digits.startsWith("0")) {
    // Format local français, ex. "06 12 34 56 78" -> "33612345678".
    return `33${digits.slice(1)}`;
  }
  if (digits.length === 11 && digits.startsWith("33")) {
    // Indicatif déjà présent mais sans "+", ex. "33612345678".
    return digits;
  }
  return null;
}

export function buildWhatsAppLink(phone: string | undefined, message: string): string | null {
  if (!phone) return null;
  const normalized = normalizePhoneToWhatsAppDigits(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
