import { type SchemaTypeDefinition } from "sanity";

import seo from "./objects/seo";
import imageWithAlt from "./objects/imageWithAlt";
import localeString from "./objects/localeString";
import localeText from "./objects/localeText";
import localeBlockContent from "./objects/localeBlockContent";
import activity from "./activity";
import service from "./service";
import sortie from "./sortie";
import article from "./article";
import booking from "./booking";
import home from "./home";
import about from "./about";
import faq from "./faq";
import siteSettings from "./siteSettings";

export const schemaTypes: SchemaTypeDefinition[] = [
  // Objets réutilisables
  seo,
  imageWithAlt,
  localeString,
  localeText,
  localeBlockContent,
  // Collections
  activity,
  service,
  sortie,
  article,
  booking,
  // Singletons
  home,
  about,
  faq,
  siteSettings,
];

/** Noms des documents singletons — un seul exemplaire, pas de liste. */
export const SINGLETON_TYPES = new Set(["home", "about", "faq", "siteSettings"]);
