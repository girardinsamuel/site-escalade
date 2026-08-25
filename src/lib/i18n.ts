import { po } from "gettext-parser";

import frPo from "../i18n/fr.po?raw";
import enPo from "../i18n/en.po?raw";

/**
 * Chaînes d'interface (boutons, aria-label, messages...) traduites via des
 * fichiers `.po` (src/i18n/*.po, éditables avec Poedit) — voir README
 * §"Site bilingue". Ne concerne PAS le contenu Sanity (titres/descriptions
 * d'activités, Portable Text...), qui a son propre mécanisme `{fr, en}`
 * par champ (voir sanity/schemaTypes/objects/locale*.ts et
 * src/lib/sanity/queries.ts).
 *
 * Import `?raw` (Vite) : le contenu des `.po` est inliné en texte dans le
 * bundle **au build** — pas de lecture fichier à l'exécution, donc rien à
 * casser une fois le code empaqueté pour la fonction serverless Vercel.
 * Site 100 % SSG : aucun JS de traduction n'est envoyé au navigateur, les
 * chaînes sont figées dans le HTML généré.
 */

export type Locale = "fr" | "en";
export const LOCALES: Locale[] = ["fr", "en"];
export const DEFAULT_LOCALE: Locale = "fr";

interface PoTranslation {
  msgid: string;
  msgstr: string[];
}

function parseDictionary(raw: string): Record<string, string> {
  const parsed = po.parse(raw);
  const table: Record<string, string> = {};

  for (const translation of Object.values(
    parsed.translations[""] as Record<string, PoTranslation>,
  )) {
    if (!translation.msgid) continue; // en-tête du fichier (msgid vide)
    table[translation.msgid] = translation.msgstr[0] || translation.msgid;
  }

  return table;
}

const dictionaries: Record<Locale, Record<string, string>> = {
  fr: parseDictionary(frPo),
  en: parseDictionary(enPo),
};

/** Retombe sur le français si `currentLocale` est absent/inconnu (ex. page 404 hors routage i18n). */
export function resolveLocale(currentLocale: string | undefined): Locale {
  return currentLocale === "en" ? "en" : "fr";
}

/** Traduit un `msgid` — retombe sur le français, puis sur le `msgid` lui-même si vraiment introuvable. */
export function t(msgid: string, locale: Locale): string {
  return dictionaries[locale]?.[msgid] ?? dictionaries[DEFAULT_LOCALE][msgid] ?? msgid;
}
