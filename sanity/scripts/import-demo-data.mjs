// Importe un jeu de données de démonstration dans le dataset Sanity configuré.
// Usage : npm run import-demo (depuis /sanity, avec sanity/.env renseigné :
// SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET, SANITY_API_WRITE_TOKEN).
//
// Toutes les données sont fictives et clairement identifiables comme telles
// (voir README §"Données de démonstration"). Le script est idempotent : les
// documents utilisent des _id fixes, le réexécuter met simplement à jour le
// même contenu (`createOrReplace`).

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createClient } from "@sanity/client";
import dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, "..", ".env") });

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || "production";
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !token) {
  console.error(
    "SANITY_STUDIO_PROJECT_ID et SANITY_API_WRITE_TOKEN sont requis (voir sanity/.env.example).",
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2025-01-01",
  token,
  useCdn: false,
});

const IMAGES_DIR = process.env.DEMO_IMAGES_DIR;
if (!IMAGES_DIR) {
  console.error("La variable DEMO_IMAGES_DIR (dossier des images générées) est requise.");
  process.exit(1);
}

const assetIds = new Map();

async function uploadImage(filename) {
  if (assetIds.has(filename)) return assetIds.get(filename);

  // Réutilise l'asset existant s'il a déjà été importé lors d'un run précédent
  // (évite d'accumuler des doublons dans la médiathèque à chaque réimport).
  const existingId = await client.fetch(
    /* groq */ `*[_type == "sanity.imageAsset" && originalFilename == $name][0]._id`,
    { name: `${filename}.jpg` },
  );
  if (existingId) {
    assetIds.set(filename, existingId);
    console.log(`  ↺ image "${filename}" déjà présente, réutilisée`);
    return existingId;
  }

  const path = join(IMAGES_DIR, `${filename}.jpg`);
  const asset = await client.assets.upload("image", readFileSync(path), {
    filename: `${filename}.jpg`,
  });
  assetIds.set(filename, asset._id);
  console.log(`  ↑ image "${filename}" importée`);
  return asset._id;
}

async function image(filename, alt) {
  const assetId = await uploadImage(filename);
  return { _type: "imageWithAlt", asset: { _type: "reference", _ref: assetId }, alt };
}

function block(text, style = "normal") {
  return {
    _type: "block",
    _key: randomUUID(),
    style,
    markDefs: [],
    children: [{ _type: "span", _key: randomUUID(), text, marks: [] }],
  };
}

function pt(...paragraphs) {
  return paragraphs.map((p) => block(p));
}

/** Liste à puces Portable Text (voir Activity.description → bandeau "Nos activités" de l'accueil). */
function bulletList(...items) {
  return items.map((text) => ({
    _type: "block",
    _key: randomUUID(),
    style: "normal",
    listItem: "bullet",
    level: 1,
    markDefs: [],
    children: [{ _type: "span", _key: randomUUID(), text, marks: [] }],
  }));
}

function ref(id) {
  return { _type: "reference", _ref: id };
}

async function upsert(doc) {
  await client.createOrReplace(doc);
  console.log(`  ✓ ${doc._type} "${doc._id}"`);
}

async function run() {
  console.log(`Import du jeu de données de démonstration dans ${projectId}/${dataset}…\n`);

  // ---- Activités ----------------------------------------------------------
  console.log("Activités");

  await upsert({
    _id: "activity-escalade",
    _type: "activity",
    // Champs `{ fr, en }` — voir la note équivalente dans la boucle
    // Prestations plus bas.
    title: { fr: "Escalade" },
    slug: { current: "escalade" },
    shortDescription: {
      fr: "Découvrir l'escalade en falaise, du premier contact avec le rocher à l'autonomie.",
    },
    description: {
      fr: [
        ...pt(
          "L'escalade en falaise est le meilleur point d'entrée dans la grimpe en milieu naturel : elle permet d'apprendre les bases de la sécurité, de la gestuelle et de la lecture de voie dans un cadre encadré et progressif.",
          "Du baudrier à la tête de cordée, chaque séance est adaptée au niveau et aux objectifs du groupe.",
        ),
        ...bulletList(
          "Encadrement en petit groupe, du baudrier à la tête de cordée",
          "Matériel technique fourni",
          "Sites adaptés à tous les niveaux, du débutant au confirmé",
        ),
      ],
    },
    minPrice: 35,
    coverImage: await image("activity-escalade-cover", "Falaise d'escalade en lumière du matin"),
    textureImage: await image("activity-escalade-texture", "Texture de roche calcaire"),
    gallery: [
      await image("activity-escalade-1", "Grimpeur en cours d'ascension sur une voie en falaise"),
    ],
    order: 0,
  });

  await upsert({
    _id: "activity-grande-voie",
    _type: "activity",
    title: { fr: "Grande voie" },
    slug: { current: "grande-voie" },
    shortDescription: {
      fr: "Courses en plusieurs longueurs sur du terrain d'aventure, pour grimper en cordée autonome, du relais à la lecture d'itinéraire.",
    },
    description: {
      fr: [
        ...pt(
          "La grande voie demande une gestion de cordée plus poussée : relais, communication, lecture du terrain sur plusieurs longueurs d'escalade.",
          "Ces sorties s'adressent aux grimpeurs souhaitant progresser vers plus d'engagement, à leur rythme et en toute sécurité.",
        ),
        ...bulletList(
          "Progression vers l'autonomie sur plusieurs longueurs",
          "Gestion de cordée et de relais",
          "Courses choisies selon la météo et le niveau du groupe",
        ),
      ],
    },
    minPrice: 130,
    coverImage: await image(
      "activity-grandevoie-cover",
      "Cordée en cours d'ascension sur une grande voie",
    ),
    textureImage: await image("activity-grandevoie-texture", "Texture de roche granit"),
    gallery: [await image("activity-grandevoie-1", "Grimpeur au relais sur une grande voie")],
    order: 1,
  });

  await upsert({
    _id: "activity-trad",
    _type: "activity",
    title: { fr: "Trad / coinceurs" },
    slug: { current: "trad" },
    shortDescription: {
      fr: "Escalade traditionnelle et pose de protections amovibles (friends, coinceurs), pour grimper en autonomie sur le terrain d'aventure.",
    },
    description: {
      fr: [
        ...pt(
          "L'escalade traditionnelle (« trad ») consiste à poser ses propres protections amovibles au fur et à mesure de la progression, sans équipement fixe en place.",
          "C'est une pratique exigeante en technique et en jugement, qui s'apprend progressivement, protection après protection.",
        ),
        ...bulletList(
          "Pose et retrait de protections amovibles (friends, coinceurs)",
          "Lecture de la roche et choix des points d'assurage",
          "Progression encadrée, à son rythme",
        ),
      ],
    },
    minPrice: 150,
    coverImage: await image("activity-trad-cover", "Grimpeur posant une protection amovible"),
    textureImage: await image("activity-trad-texture", "Texture de roche grès"),
    gallery: [await image("activity-trad-1", "Coinceurs et friends sur un baudrier")],
    order: 2,
  });

  await upsert({
    _id: "activity-via-ferrata",
    _type: "activity",
    title: { fr: "Via Ferrata" },
    slug: { current: "via-ferrata" },
    shortDescription: {
      fr: "Parcours équipés en falaise, accessibles en famille comme entre sportifs confirmés.",
    },
    description: {
      fr: [
        ...pt(
          "La via ferrata permet de découvrir la verticalité sur des parcours équipés, avec un encadrement qui s'adapte au niveau de chacun — des familles aux amateurs de sensations.",
        ),
        ...bulletList(
          "Parcours accessibles dès 8 ans",
          "Matériel fourni (baudrier, longe, casque)",
          "Encadrement adapté aux familles comme aux sportifs confirmés",
        ),
      ],
    },
    minPrice: 40,
    coverImage: await image("activity-viaferrata-cover", "Parcours de via ferrata en paroi"),
    textureImage: await image("activity-viaferrata-texture", "Texture de roche conglomérat"),
    gallery: [
      await image("activity-viaferrata-1", "Passage aérien sur un parcours de via ferrata"),
    ],
    order: 3,
  });

  await upsert({
    _id: "activity-formations-clubs",
    _type: "activity",
    title: { fr: "Formations clubs" },
    slug: { current: "formations-clubs" },
    shortDescription: {
      fr: "Encadrement et formation pour les clubs et associations : perfectionnement technique, préparation à l'encadrement, journées à la carte.",
    },
    description: {
      fr: [
        ...pt(
          "En complément des sorties individuelles, ces journées s'adressent aux clubs et associations qui souhaitent faire progresser leurs adhérents ou préparer l'encadrement de futures sorties.",
        ),
        ...bulletList(
          "Séances adaptées au niveau et aux objectifs du club",
          "Contenu personnalisable : technique, sécurité, encadrement",
          "Intervention sur le site du club ou en falaise",
        ),
      ],
    },
    minPrice: 250,
    coverImage: await image(
      "activity-formationsclubs-cover",
      "Séance de formation encadrée pour un groupe de club",
    ),
    gallery: [
      await image("activity-formationsclubs-1", "Encadrant expliquant une manipulation à un groupe"),
    ],
    order: 4,
  });

  // ---- Prestations ----------------------------------------------------------
  console.log("\nPrestations");
  const services = [
    {
      _id: "service-initiation-falaise",
      title: "Initiation falaise",
      slug: "initiation-falaise",
      activity: "activity-escalade",
      locations: ["Falaises locales"],
      difficulty: "beginner",
      minGroupSize: 2,
      maxGroupSize: 6,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 55,
      minGroupPrice: 45,
      shortDescription:
        "Une demi-journée pour découvrir les bases de la grimpe en falaise encadrée.",
      image: "service-initiation-falaise",
      planning: pt("Demi-journée (3 heures environ). Aucune expérience requise."),
    },
    {
      _id: "service-stage-decouverte-falaise",
      title: "Stage découverte falaise",
      slug: "stage-decouverte-falaise",
      activity: "activity-escalade",
      locations: ["Massif de la Chartreuse", "Presles"],
      difficulty: "beginner",
      minGroupSize: 2,
      maxGroupSize: 6,
      minDurationDays: 2,
      maxDurationDays: 4,
      minIndividualPrice: 120,
      minGroupPrice: 100,
      shortDescription:
        "Un stage sur plusieurs jours pour progresser du baudrier à l'autonomie en second de cordée.",
      image: "service-stage-decouverte",
      planning: pt(
        "Le stage peut se dérouler sur 2, 3 ou 4 jours selon la progression souhaitée — le contenu s'adapte à la durée choisie, sans engagement financier différent par journée ajoutée.",
        "Jour 1 : sécurité et manipulation de corde. Jours suivants : mise en pratique sur sites variés, progression vers l'autonomie.",
      ),
    },
    {
      _id: "service-stage-perfectionnement-falaise",
      title: "Stage perfectionnement falaise",
      slug: "stage-perfectionnement-falaise",
      activity: "activity-escalade",
      locations: ["Massif de la Chartreuse"],
      difficulty: "confirmed",
      minGroupSize: 2,
      maxGroupSize: 6,
      minDurationDays: 2,
      maxDurationDays: 4,
      minIndividualPrice: 140,
      minGroupPrice: 115,
      shortDescription:
        "Pour affiner sa lecture de voie, sa gestuelle et gagner en autonomie sur les longueurs difficiles.",
      image: "service-stage-perfectionnement",
      planning: pt(
        "Sur 2 à 4 jours selon le niveau du groupe, avec choix de sites adaptés chaque matin.",
      ),
    },
    {
      _id: "service-initiation-grande-voie",
      title: "Initiation grande voie",
      slug: "initiation-grande-voie",
      activity: "activity-grande-voie",
      locations: ["Vercors"],
      difficulty: "beginner",
      minGroupSize: 1,
      maxGroupSize: 3,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 130,
      shortDescription:
        "Premiers pas en grande voie encadrée : relais, communication de cordée, gestion du matériel.",
      image: "service-initiation-grandevoie",
    },
    {
      _id: "service-perfectionnement-trad",
      title: "Perfectionnement trad",
      slug: "perfectionnement-trad",
      activity: "activity-trad",
      locations: ["Vercors"],
      difficulty: "confirmed",
      minGroupSize: 1,
      maxGroupSize: 3,
      minDurationDays: 1,
      maxDurationDays: 2,
      minIndividualPrice: 150,
      shortDescription:
        "Pose de protections amovibles et lecture du terrain d'aventure pour grimper en autonomie.",
      image: "service-perfectionnement-trad",
    },
    {
      _id: "service-grande-voie-multi-longueurs",
      title: "Grande voie multi-longueurs",
      slug: "grande-voie-multi-longueurs",
      activity: "activity-grande-voie",
      locations: ["Écrins"],
      difficulty: "confirmed",
      minGroupSize: 1,
      maxGroupSize: 2,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 180,
      shortDescription:
        "Une course en plusieurs longueurs encadrée, pour vivre une vraie journée d'engagement en montagne.",
      image: "service-grandevoie-multi",
    },
    {
      _id: "service-formation-encadrement-club",
      title: "Formation encadrement club",
      slug: "formation-encadrement-club",
      activity: "activity-formations-clubs",
      locations: ["Sur site du club", "Falaises locales"],
      difficulty: "confirmed",
      minGroupSize: 4,
      maxGroupSize: 10,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 250,
      shortDescription:
        "Une journée pour préparer des adhérents de club à l'encadrement : sécurité, manipulations, pédagogie.",
      image: "service-formation-encadrement-club",
      planning: pt("Journée sur mesure selon le niveau et les objectifs du club — contenu à discuter en amont."),
    },
    {
      _id: "service-decouverte-via-ferrata",
      title: "Découverte via ferrata",
      slug: "decouverte-via-ferrata",
      activity: "activity-via-ferrata",
      locations: ["Massif de la Chartreuse"],
      difficulty: "beginner",
      minGroupSize: 2,
      maxGroupSize: 8,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 45,
      minGroupPrice: 38,
      shortDescription:
        "Une première via ferrata accessible pour découvrir la discipline en toute sécurité.",
      image: "service-decouverte-viaferrata",
    },
    {
      _id: "service-via-ferrata-famille",
      title: "Via ferrata en famille",
      slug: "via-ferrata-famille",
      activity: "activity-via-ferrata",
      locations: ["Massif de la Chartreuse"],
      difficulty: "beginner",
      minGroupSize: 2,
      maxGroupSize: 6,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 40,
      shortDescription:
        "Un parcours adapté aux familles, pour partager une aventure verticale accessible dès 8 ans.",
      image: "service-viaferrata-famille",
    },
    {
      _id: "service-via-ferrata-sportive",
      title: "Via ferrata sportive",
      slug: "via-ferrata-sportive",
      activity: "activity-via-ferrata",
      locations: ["Vercors"],
      difficulty: "confirmed",
      minGroupSize: 2,
      maxGroupSize: 6,
      minDurationDays: 1,
      maxDurationDays: 1,
      minIndividualPrice: 60,
      shortDescription: "Un parcours engagé pour les amateurs de sensations et de grand vide.",
      image: "service-viaferrata-sportive",
    },
  ];

  for (const s of services) {
    await upsert({
      _id: s._id,
      _type: "service",
      // Champs `{ fr, en }` (localeString/localeText/localeBlockContent) —
      // seul le français est peuplé par les données de démo, l'anglais se
      // remplit à la main dans le Studio (voir README §18).
      title: { fr: s.title },
      slug: { current: s.slug },
      activity: ref(s.activity),
      locations: s.locations,
      difficulty: s.difficulty,
      minGroupSize: s.minGroupSize,
      maxGroupSize: s.maxGroupSize,
      minDurationDays: s.minDurationDays,
      maxDurationDays: s.maxDurationDays,
      minIndividualPrice: s.minIndividualPrice,
      ...(s.minGroupPrice && { minGroupPrice: s.minGroupPrice }),
      shortDescription: { fr: s.shortDescription },
      description: { fr: pt(s.shortDescription) },
      ...(s.planning && { planning: { fr: s.planning } }),
      coverImage: await image(s.image, s.title),
    });
  }

  // ---- Sorties ----------------------------------------------------------
  console.log("\nSorties");
  const sorties = [
    {
      _id: "sortie-presles-2026",
      title: "Week-end escalade à Presles",
      slug: "presles-2026",
      activity: "activity-escalade",
      status: "upcoming",
      difficulty: "confirmed",
      startDate: "2026-09-12T08:30:00.000Z",
      endDate: "2026-09-13T18:00:00.000Z",
      location: "Presles, Vercors",
      maxPlaces: 6,
      registeredCount: 4,
      featured: true,
      bookingOpen: true,
      individualPrice: 95,
      minParticipantsForConfirmed: 4,
      shortDescription:
        "Deux jours d'escalade sur le site mythique de Presles, en calcaire technique.",
      image: "sortie-presles-cover",
    },
    {
      _id: "sortie-verdon-2026",
      title: "Grandes voies dans les Gorges du Verdon",
      slug: "gorges-du-verdon-2026",
      activity: "activity-grande-voie",
      status: "upcoming",
      difficulty: "confirmed",
      startDate: "2026-10-03T08:00:00.000Z",
      endDate: "2026-10-05T17:00:00.000Z",
      location: "Gorges du Verdon",
      maxPlaces: 4,
      registeredCount: 4,
      featured: false,
      shortDescription:
        "Trois jours de grandes voies au-dessus du Verdon, pour cordées autonomes confirmées.",
      image: "sortie-verdon-cover",
    },
    {
      _id: "sortie-chartreuse-2026",
      title: "Découverte via ferrata en Chartreuse",
      slug: "decouverte-chartreuse-2026",
      activity: "activity-via-ferrata",
      status: "upcoming",
      difficulty: "beginner",
      startDate: "2026-09-20T09:00:00.000Z",
      location: "Massif de la Chartreuse",
      maxPlaces: 8,
      registeredCount: 0,
      featured: true,
      bookingOpen: true,
      individualPrice: 55,
      minParticipantsForConfirmed: 4,
      privateGroupPrice: 380,
      shortDescription: "Une journée découverte accessible à tous, en petit groupe.",
      image: "sortie-chartreuse-cover",
    },
    {
      _id: "sortie-ecrins-2025",
      title: "Course en grande voie dans les Écrins",
      slug: "ecrins-2025",
      activity: "activity-grande-voie",
      status: "completed",
      difficulty: "confirmed",
      startDate: "2025-07-14T07:00:00.000Z",
      endDate: "2025-07-16T18:00:00.000Z",
      location: "Massif des Écrins",
      maxPlaces: 4,
      registeredCount: 4,
      featured: true,
      shortDescription:
        "Trois jours d'ascension dans un cadre exceptionnel, entre bivouac et grandes voies engagées.",
      image: "sortie-ecrins-cover",
      gallery: ["sortie-ecrins-1"],
    },
    {
      _id: "sortie-buoux-2025",
      title: "Sortie initiation à Buoux",
      slug: "buoux-2025",
      activity: "activity-escalade",
      status: "completed",
      difficulty: "beginner",
      startDate: "2025-05-10T09:00:00.000Z",
      location: "Buoux, Luberon",
      maxPlaces: 6,
      registeredCount: 5,
      featured: false,
      shortDescription:
        "Une journée d'initiation sur l'un des plus beaux sites d'escalade du Luberon.",
      image: "sortie-buoux-cover",
      gallery: ["sortie-buoux-1"],
    },
    {
      _id: "sortie-ceuse-2025",
      title: "Week-end grimpe à Céüse",
      slug: "ceuse-2025",
      activity: "activity-escalade",
      status: "completed",
      difficulty: "confirmed",
      startDate: "2025-08-02T08:00:00.000Z",
      endDate: "2025-08-03T18:00:00.000Z",
      location: "Céüse, Hautes-Alpes",
      maxPlaces: 5,
      registeredCount: 5,
      featured: true,
      shortDescription: "Deux jours sur l'un des spots de grimpe les plus réputés d'Europe.",
      image: "sortie-ceuse-cover",
      gallery: ["sortie-ceuse-1"],
    },
    {
      _id: "sortie-annecy-2026",
      title: "Via ferrata hivernale à Annecy",
      slug: "annecy-hiver-2026",
      activity: "activity-via-ferrata",
      status: "cancelled",
      difficulty: "beginner",
      startDate: "2026-02-14T09:00:00.000Z",
      location: "Bornes-Annecy",
      maxPlaces: 6,
      registeredCount: 0,
      featured: false,
      shortDescription: "Sortie annulée en raison de conditions météorologiques défavorables.",
      image: "sortie-annecy-cover",
    },
  ];

  for (const s of sorties) {
    await upsert({
      _id: s._id,
      _type: "sortie",
      // Champs `{ fr, en }` — voir la note équivalente dans la boucle
      // Prestations ci-dessus.
      title: { fr: s.title },
      slug: { current: s.slug },
      status: s.status,
      activity: ref(s.activity),
      difficulty: s.difficulty,
      startDate: s.startDate,
      ...(s.endDate && { endDate: s.endDate }),
      location: s.location,
      maxPlaces: s.maxPlaces,
      registeredCount: s.registeredCount,
      featured: s.featured,
      bookingOpen: s.bookingOpen ?? false,
      ...(s.individualPrice !== undefined && { individualPrice: s.individualPrice }),
      ...(s.minParticipantsForConfirmed !== undefined && {
        minParticipantsForConfirmed: s.minParticipantsForConfirmed,
      }),
      ...(s.privateGroupPrice !== undefined && { privateGroupPrice: s.privateGroupPrice }),
      shortDescription: { fr: s.shortDescription },
      description: { fr: pt(s.shortDescription) },
      coverImage: await image(s.image, s.title),
      ...(s.gallery && { gallery: await Promise.all(s.gallery.map((g) => image(g, s.title))) }),
    });
  }

  // ---- Articles ----------------------------------------------------------
  console.log("\nArticles");
  const articles = [
    {
      _id: "article-baudrier",
      title: "Bien choisir son premier baudrier",
      slug: "bien-choisir-son-premier-baudrier",
      publishedAt: "2026-08-10T08:00:00.000Z",
      excerpt:
        "Quelques repères simples pour choisir un baudrier adapté à ses premières sorties en falaise.",
      image: "article-1",
      body: pt(
        "Le choix du premier baudrier dépend surtout du confort et de la fréquence de pratique — inutile de viser le modèle le plus léger du marché pour débuter.",
        "Un essai en magasin, avec un vrai temps de suspension, reste le meilleur moyen de vérifier le confort avant d'acheter.",
      ),
    },
    {
      _id: "article-carnet-ecrins",
      title: "Carnet de sortie — Écrins",
      slug: "carnet-de-sortie-ecrins",
      publishedAt: "2025-07-20T08:00:00.000Z",
      excerpt: "Retour en images sur trois jours d'ascension dans le massif des Écrins.",
      image: "article-2",
      body: pt(
        "Trois jours de cordée, un bivouac en altitude et une météo capricieuse : retour sur une sortie mémorable dans les Écrins.",
        "Ce type de course demande une préparation physique et technique solide, mais reste accessible à toute cordée autonome bien encadrée.",
      ),
    },
    {
      _id: "article-grimper-automne",
      title: "Grimper en automne",
      slug: "grimper-en-automne",
      publishedAt: "2025-11-15T08:00:00.000Z",
      excerpt: "Pourquoi l'automne est l'une des meilleures saisons pour grimper en falaise.",
      image: "article-3",
      body: pt(
        "Températures douces, rocher sec et affluence réduite sur les sites : l'automne offre souvent les meilleures conditions de grimpe de l'année.",
      ),
    },
    {
      _id: "article-premiere-via-ferrata",
      title: "Préparer sa première via ferrata",
      slug: "preparer-sa-premiere-via-ferrata",
      publishedAt: "2026-05-04T08:00:00.000Z",
      excerpt:
        "Équipement, condition physique, appréhension du vide : comment bien préparer sa première via ferrata.",
      image: "article-4",
      body: pt(
        "La via ferrata ne demande pas de compétence technique particulière, mais une bonne condition physique générale et l'acceptation du vide restent utiles.",
        "Le matériel spécifique (baudrier, longe, casque) est fourni lors des sorties encadrées.",
      ),
    },
    {
      _id: "article-noeud-huit",
      section: "boite-a-outils",
      title: "Le nœud en huit, pas à pas",
      slug: "noeud-en-huit-pas-a-pas",
      publishedAt: "2026-03-02T08:00:00.000Z",
      excerpt: "Le nœud d'encordement de base, expliqué étape par étape — à réviser sans modération.",
      image: "article-noeud-huit",
      body: pt(
        "Le nœud en huit (ou huit double) est le nœud d'encordement standard en escalade : simple, fiable, et facilement vérifiable au coup d'œil.",
        "Comme toute manip de sécurité, il s'apprend en présence d'un encadrant puis se pratique régulièrement — y compris longtemps après un stage.",
      ),
    },
    {
      _id: "article-verification-partenaire",
      section: "boite-a-outils",
      title: "La vérification partenaire, un réflexe",
      slug: "verification-partenaire-un-reflexe",
      publishedAt: "2026-04-18T08:00:00.000Z",
      excerpt: "Trois points à vérifier systématiquement avant de partir dans une voie, en quelques secondes.",
      image: "article-verification-partenaire",
      body: pt(
        "Nœud, baudrier, système d'assurage : la vérification croisée entre partenaires de cordée ne prend que quelques secondes et évite l'essentiel des incidents évitables.",
        "Un bon réflexe à garder à vie, quel que soit le niveau ou l'ancienneté de la cordée.",
      ),
    },
  ];

  for (const a of articles) {
    await upsert({
      _id: a._id,
      _type: "article",
      section: a.section ?? "aventures",
      title: { fr: a.title },
      slug: { current: a.slug },
      publishedAt: a.publishedAt,
      excerpt: { fr: a.excerpt },
      content: { fr: a.body },
      coverImage: await image(a.image, a.title),
    });
  }

  // ---- Singletons ----------------------------------------------------------
  console.log("\nSingletons");
  await upsert({
    _id: "siteSettings",
    _type: "siteSettings",
    siteName: "L'Atelier Vertical",
    email: "contact@atelier-vertical.example",
    phone: "06 00 00 00 00",
    instagram: "https://www.instagram.com/",
    address: "Massif de la Chartreuse, Isère",
    defaultSeo: {
      metaDescription: {
        fr: "Cours et stages d'escalade, grande voie et via ferrata en petit groupe, encadrés par un moniteur diplômé.",
      },
    },
  });

  await upsert({
    _id: "home",
    _type: "home",
    heroTitle: { fr: "Grimper, apprendre, progresser — en pleine nature" },
    heroSubtitle: {
      fr: "Escalade, grande voie et via ferrata encadrées en petit groupe, du premier contact avec le rocher aux courses engagées.",
    },
    heroImage: await image("home-hero", "Grimpeur en falaise au lever du jour"),
    featuredServices: [
      "service-stage-decouverte-falaise",
      "service-initiation-grande-voie",
      "service-decouverte-via-ferrata",
    ].map(ref),
    ctaLabel: { fr: "Me contacter" },
    ctaHref: "/contact",
  });

  await upsert({
    _id: "about",
    _type: "about",
    title: { fr: "Qui suis-je" },
    introduction: {
      fr: "Moniteur d'escalade, je partage mon temps entre la falaise et la montagne pour transmettre la grimpe dans les meilleures conditions de sécurité et de plaisir.",
    },
    portrait: await image("about-portrait", "Portrait du moniteur en falaise"),
    biography: {
      fr: pt(
        "[Contenu d'exemple à remplacer] Passionné de grimpe depuis toujours, j'ai fait de cette passion mon métier pour la transmettre au plus grand nombre, dans le respect du milieu naturel.",
        "[Contenu d'exemple à remplacer] J'encadre des sorties et des stages toute l'année, pour tous les niveaux, seul ou en petit groupe.",
      ),
    },
    qualifications: [
      "[Diplôme d'État Alpinisme-Escalade — exemple à remplacer]",
      "[Formation premiers secours en milieu isolé — exemple à remplacer]",
      "[Qualification complémentaire — exemple à remplacer]",
    ].map((text) => ({ fr: text })),
    gallery: [
      await image("about-1", "En cours d'encadrement sur une falaise"),
      await image("about-2", "En montagne lors d'une sortie encadrée"),
    ],
  });

  await upsert({
    _id: "faq",
    _type: "faq",
    title: { fr: "Questions fréquentes" },
    intro: {
      fr: "Les réponses aux questions les plus courantes avant de réserver une sortie ou un stage.",
    },
    items: [
      {
        _key: "faq-niveau",
        question: { fr: "Je n'ai jamais grimpé, puis-je participer ?" },
        answer: {
          fr: pt(
            "[Contenu d'exemple à remplacer] Oui, la plupart des sorties et stages sont ouverts aux débutants. L'encadrement et le rythme s'adaptent au niveau du groupe.",
          ),
        },
      },
      {
        _key: "faq-materiel",
        question: { fr: "Faut-il avoir son propre matériel ?" },
        answer: {
          fr: pt(
            "[Contenu d'exemple à remplacer] Non, le matériel technique (baudrier, casque, corde, chaussons) est fourni. Prévoyez simplement une tenue adaptée à la météo et de bonnes chaussures de marche.",
          ),
        },
      },
      {
        _key: "faq-annulation",
        question: { fr: "Que se passe-t-il en cas de météo défavorable ?" },
        answer: {
          fr: pt(
            "[Contenu d'exemple à remplacer] La sortie est reportée ou remplacée par une activité repli. Vous êtes prévenu·e au plus tard la veille.",
          ),
        },
      },
      {
        _key: "faq-reservation",
        question: { fr: "Comment réserver ma place ?" },
        answer: {
          fr: pt(
            "[Contenu d'exemple à remplacer] Depuis la page d'une sortie ou d'une prestation, via le formulaire de contact, ou directement par WhatsApp.",
          ),
        },
      },
    ],
  });

  // Migration ponctuelle : "Grande voie / Trad" a été scindée en deux
  // activités distinctes (ci-dessus). Suppression de l'ancien document
  // combiné, une fois que les prestations/sorties qui le référençaient ont
  // été réassignées — sans effet si le script est relancé (déjà supprimé).
  await client.delete("activity-grande-voie-trad");

  console.log("\n✓ Import terminé.");
}

run().catch((error) => {
  console.error("\n✗ Échec de l'import :", error);
  process.exit(1);
});
