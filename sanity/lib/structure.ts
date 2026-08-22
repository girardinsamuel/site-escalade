import { CalendarIcon } from "@sanity/icons/Calendar";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { HomeIcon } from "@sanity/icons/Home";
import { TagIcon } from "@sanity/icons/Tag";
import { BasketIcon } from "@sanity/icons/Basket";
import { CogIcon } from "@sanity/icons/Cog";
import { UserIcon } from "@sanity/icons/User";
import type { StructureBuilder } from "sanity/structure";

import { SINGLETON_TYPES } from "../schemaTypes";

/**
 * Structure personnalisée du Studio : les singletons (Accueil, Qui suis-je,
 * Paramètres) apparaissent comme des documents uniques en tête de liste,
 * les collections comme des listes classiques en dessous.
 */
export const structure = (S: StructureBuilder) =>
  S.list()
    .title("Contenu")
    .items([
      S.listItem()
        .title("Page d'accueil")
        .icon(HomeIcon)
        .child(S.document().schemaType("home").documentId("home")),
      S.listItem()
        .title("Qui suis-je")
        .icon(UserIcon)
        .child(S.document().schemaType("about").documentId("about")),
      S.listItem()
        .title("Paramètres du site")
        .icon(CogIcon)
        .child(S.document().schemaType("siteSettings").documentId("siteSettings")),
      S.divider(),
      S.listItem()
        .title("Activités")
        .icon(TagIcon)
        .child(S.documentTypeList("activity").title("Activités")),
      S.listItem()
        .title("Prestations")
        .icon(BasketIcon)
        .child(S.documentTypeList("service").title("Prestations")),
      S.listItem()
        .title("Sorties")
        .icon(CalendarIcon)
        .child(S.documentTypeList("sortie").title("Sorties")),
      S.listItem()
        .title("Articles")
        .icon(DocumentTextIcon)
        .child(S.documentTypeList("article").title("Articles")),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) =>
          item.getId() &&
          !SINGLETON_TYPES.has(item.getId()!) &&
          !["activity", "service", "sortie", "article"].includes(item.getId()!),
      ),
    ]);
