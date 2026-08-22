import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";

import { schemaTypes, SINGLETON_TYPES } from "./schemaTypes";
import { structure } from "./lib/structure";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || "production";

if (!projectId) {
  throw new Error(
    "SANITY_STUDIO_PROJECT_ID est manquant. Copiez sanity/.env.example vers sanity/.env et renseignez-le.",
  );
}

export default defineConfig({
  name: "site-escalade",
  title: "Moniteur d'escalade — Studio",

  projectId,
  dataset,

  plugins: [structureTool({ structure }), visionTool()],

  schema: {
    types: schemaTypes,
    // Empêche la création de doublons pour les singletons depuis le menu
    // "Nouveau document" — ils ne sont accessibles que via la structure.
    templates: (templates) =>
      templates.filter(({ schemaType }) => !SINGLETON_TYPES.has(schemaType)),
  },

  document: {
    // Retire les actions "dupliquer"/"supprimer" sur les singletons.
    actions: (input, context) =>
      SINGLETON_TYPES.has(context.schemaType)
        ? input.filter(({ action }) => action && !["duplicate", "delete"].includes(action))
        : input,
  },
});
