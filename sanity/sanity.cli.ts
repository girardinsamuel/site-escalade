import { defineCliConfig } from "sanity/cli";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || "production";

export default defineCliConfig({
  api: { projectId, dataset },
  // Studio hébergé (https://ecole-verticale.sanity.studio) — voir README §5.
  // Toujours déployé avec SANITY_STUDIO_DATASET=production explicite (voir
  // README §13), quel que soit le dataset configuré localement.
  deployment: {
    appId: "snu57zwxo3bqu2xu19wch38u",
  },
});
