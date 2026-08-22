/**
 * Validation du formulaire de contact — volontairement écrite à la main
 * (le formulaire est simple, une dépendance de validation serait
 * disproportionnée).
 */

export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  consent: boolean;
}

export type ContactFieldErrors = Partial<Record<keyof ContactFormData, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactForm(data: ContactFormData): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  if (!data.name.trim()) errors.name = "Merci d'indiquer votre nom.";
  else if (data.name.trim().length > 100) errors.name = "Le nom est trop long.";

  if (!data.email.trim()) errors.email = "Merci d'indiquer votre adresse e-mail.";
  else if (!EMAIL_RE.test(data.email.trim()))
    errors.email = "Cette adresse e-mail ne semble pas valide.";

  if (data.phone && data.phone.trim().length > 30)
    errors.phone = "Le numéro de téléphone est trop long.";

  if (!data.subject.trim()) errors.subject = "Merci d'indiquer un sujet.";
  else if (data.subject.trim().length > 150) errors.subject = "Le sujet est trop long.";

  if (!data.message.trim()) errors.message = "Merci de décrire votre demande.";
  else if (data.message.trim().length > 4000)
    errors.message = "Le message est trop long (4000 caractères max).";

  if (!data.consent)
    errors.consent = "Merci d'accepter que ces informations soient utilisées pour vous répondre.";

  return errors;
}

export function hasErrors(errors: ContactFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
