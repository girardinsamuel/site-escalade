import { useMemo, useState, type SubmitEvent } from "react";

import { formatPrice } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { formatRemainingPlaces, getRemainingPlaces } from "@/lib/sortie";
import type { BookingMode, BookingParticipant } from "@/lib/booking/types";

/**
 * Formulaire de réservation (île React — c'est tout l'intérêt interactif
 * de cette page : liste de participants dynamique, choix du mode, calcul
 * du montant en direct). Soumission → POST /api/bookings/create, qui
 * répond avec l'URL Stripe Checkout vers laquelle on redirige.
 */

interface SortieForBooking {
  _id: string;
  maxPlaces: number;
  registeredCount: number;
  individualPrice: number;
  privateGroupPrice?: number;
}

interface Props {
  sortie: SortieForBooking;
  locale: Locale;
}

const inputClass =
  "bg-paper text-ink focus:border-coral-500 w-full rounded-md border border-stone-300 px-3.5 py-2.5 text-sm placeholder:text-stone-500 focus:outline-none";

function emptyParticipant(): BookingParticipant {
  return { firstName: "", lastName: "", phone: "" };
}

export default function BookingForm({ sortie, locale }: Props) {
  const remaining = getRemainingPlaces(sortie);
  const canPrivatize = sortie.privateGroupPrice !== undefined && sortie.registeredCount === 0;

  const [mode, setMode] = useState<BookingMode>("individual");
  const [participants, setParticipants] = useState<BookingParticipant[]>([emptyParticipant()]);
  const [bookerName, setBookerName] = useState("");
  const [bookerEmail, setBookerEmail] = useState("");
  const [bookerPhone, setBookerPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const amount = useMemo(() => {
    if (mode === "private") return sortie.privateGroupPrice ?? 0;
    return sortie.individualPrice * participants.length;
  }, [mode, participants.length, sortie]);

  function updateParticipant(index: number, field: keyof BookingParticipant, value: string) {
    setParticipants((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }

  function addParticipant() {
    setParticipants((prev) => (prev.length < remaining ? [...prev, emptyParticipant()] : prev));
  }

  function removeParticipant(index: number) {
    setParticipants((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError(null);

    if (!bookerName.trim() || !bookerEmail.trim()) {
      setError(t("booking.erreur_nom_email", locale));
      return;
    }
    if (participants.some((p) => !p.firstName.trim() || !p.lastName.trim())) {
      setError(t("booking.erreur_participants", locale));
      return;
    }
    if (!consent) {
      setError(t("booking.erreur_consentement", locale));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sortieId: sortie._id,
          mode,
          participants,
          bookerName,
          bookerEmail,
          bookerPhone: bookerPhone || undefined,
          consentGiven: consent,
          locale,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? t("booking.erreur_generique", locale));
        setSubmitting(false);
        return;
      }

      window.location.href = result.url;
    } catch {
      setError(t("booking.erreur_serveur", locale));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {canPrivatize && (
        <div>
          <span className="text-ink block text-sm font-medium">{t("booking.formule", locale)}</span>
          <div className="bg-paper-dim mt-2 inline-flex flex-wrap items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => setMode("individual")}
              className={[
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                mode === "individual" ? "bg-ink text-paper" : "text-ink-soft",
              ].join(" ")}
            >
              {t("booking.rejoindre", locale).replace("{price}", formatPrice(sortie.individualPrice, locale))}
            </button>
            <button
              type="button"
              onClick={() => setMode("private")}
              className={[
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                mode === "private" ? "bg-ink text-paper" : "text-ink-soft",
              ].join(" ")}
            >
              {t("booking.privatiser", locale).replace("{price}", formatPrice(sortie.privateGroupPrice ?? 0, locale))}
            </button>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <span className="text-ink text-sm font-medium">{t("booking.participants", locale)}</span>
          <span className="text-stone-500 text-sm">{formatRemainingPlaces(remaining, locale)}</span>
        </div>

        <div className="mt-3 space-y-3">
          {participants.map((participant, index) => (
            <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
              <input
                required
                placeholder={t("booking.prenom", locale)}
                value={participant.firstName}
                onChange={(e) => updateParticipant(index, "firstName", e.target.value)}
                className={inputClass}
              />
              <input
                required
                placeholder={t("booking.nom", locale)}
                value={participant.lastName}
                onChange={(e) => updateParticipant(index, "lastName", e.target.value)}
                className={inputClass}
              />
              <input
                placeholder={t("booking.telephone_facultatif", locale)}
                value={participant.phone ?? ""}
                onChange={(e) => updateParticipant(index, "phone", e.target.value)}
                className={inputClass}
              />
              {participants.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeParticipant(index)}
                  className="text-stone-500 hover:text-coral-600 text-sm font-medium"
                >
                  {t("booking.retirer", locale)}
                </button>
              )}
            </div>
          ))}
        </div>

        {participants.length < remaining && (
          <button type="button" onClick={addParticipant} className="text-coral-600 hover:text-coral-700 mt-3 text-sm font-semibold">
            {t("booking.ajouter_participant", locale)}
          </button>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <span className="text-ink text-sm font-medium">{t("booking.vos_coordonnees", locale)}</span>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            required
            placeholder={t("booking.votre_nom", locale)}
            value={bookerName}
            onChange={(e) => setBookerName(e.target.value)}
            className={inputClass}
          />
          <input
            required
            type="email"
            placeholder={t("booking.votre_email", locale)}
            value={bookerEmail}
            onChange={(e) => setBookerEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <input
          placeholder={t("booking.votre_telephone_facultatif", locale)}
          value={bookerPhone}
          onChange={(e) => setBookerPhone(e.target.value)}
          className={`${inputClass} mt-3`}
        />
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="text-coral-600 mt-1 h-4 w-4 shrink-0 rounded border-stone-300 focus:outline-none"
        />
        <span className="text-ink-soft">{t("booking.consentement", locale)}</span>
      </label>

      {error && <p className="text-coral-600 text-sm font-medium">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-6">
        <span className="font-display text-ink text-2xl">{formatPrice(amount, locale)}</span>
        <button
          type="submit"
          disabled={submitting}
          className="bg-coral-500 text-paper shadow-[0_6px_20px_-6px_rgb(255,90,60,0.55)] hover:bg-coral-600 focus-visible:outline-coral-600 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[0.95rem] font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? t("booking.redirection", locale) : t("booking.payer_reserver", locale)}
        </button>
      </div>
    </form>
  );
}
