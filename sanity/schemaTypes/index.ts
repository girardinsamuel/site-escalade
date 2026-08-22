import { type SchemaTypeDefinition } from "sanity";

import seo from "./objects/seo";
import imageWithAlt from "./objects/imageWithAlt";
import activity from "./activity";
import service from "./service";
import sortie from "./sortie";
import article from "./article";
import home from "./home";
import about from "./about";
import siteSettings from "./siteSettings";

export const schemaTypes: SchemaTypeDefinition[] = [
  // Objets réutilisables
  seo,
  imageWithAlt,
  // Collections
  activity,
  service,
  sortie,
  article,
  // Singletons
  home,
  about,
  siteSettings,
];

/** Noms des documents singletons — un seul exemplaire, pas de liste. */
export const SINGLETON_TYPES = new Set(["home", "about", "siteSettings"]);
