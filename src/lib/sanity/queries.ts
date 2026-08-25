import { sanityClient } from "./client";
import type { Locale } from "@/lib/i18n";
import type {
  About,
  Activity,
  ActivitySummary,
  Article,
  ArticleSummary,
  BookingParticipantsFeedItem,
  Faq,
  Home,
  Service,
  ServiceSummary,
  SiteSettings,
  Sortie,
  SortieFeedItem,
  SortieSummary,
} from "./types";

/**
 * Toutes les requêtes GROQ du site sont centralisées ici — aucune requête
 * arbitraire ne doit être écrite directement dans un composant/page.
 * Les projections ne récupèrent que les champs réellement utilisés.
 */

// ---- Fragments réutilisables -------------------------------------------

const imageFragment = /* groq */ `{
  "asset": asset->{ _id, url, metadata { dimensions } },
  alt,
  hotspot
}`;

// `metaTitle`/`metaDescription` sont des objets `{fr, en}` — comme
// activityRefFragment, toute requête intégrant ce fragment doit recevoir
// `{ locale }` même si elle ne s'en sert pas directement ailleurs.
const seoFragment = /* groq */ `{
  "metaTitle": coalesce(metaTitle[$locale], metaTitle.fr),
  "metaDescription": coalesce(metaDescription[$locale], metaDescription.fr),
  socialImage ${imageFragment}
}`;

// `activity.title` est un objet `{fr, en}` — résolu ici via `$locale`
// (repli sur le français). Toute requête intégrant ce fragment (directement
// ou via serviceSummaryFragment/sortieSummaryFragment) doit donc passer
// `{ locale }` à `sanityClient.fetch()`, même si elle ne s'en sert pas
// directement ailleurs.
const activityRefFragment = /* groq */ `{
  _id,
  "title": coalesce(title[$locale], title.fr),
  "slug": slug.current
}`;

const activitySummaryFragment = /* groq */ `{
  _id,
  "title": coalesce(title[$locale], title.fr),
  "slug": slug.current,
  "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
  minPrice,
  coverImage ${imageFragment}
}`;

const serviceSummaryFragment = /* groq */ `{
  _id,
  "title": coalesce(title[$locale], title.fr),
  "slug": slug.current,
  "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
  locations,
  difficulty,
  minGroupSize,
  maxGroupSize,
  minDurationDays,
  maxDurationDays,
  minIndividualPrice,
  minGroupPrice,
  coverImage ${imageFragment},
  activity->${activityRefFragment}
}`;

const sortieSummaryFragment = /* groq */ `{
  _id,
  "title": coalesce(title[$locale], title.fr),
  "slug": slug.current,
  status,
  startDate,
  endDate,
  location,
  difficulty,
  "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
  maxPlaces,
  registeredCount,
  featured,
  coverImage ${imageFragment},
  activity->${activityRefFragment}
}`;

const articleSummaryFragment = /* groq */ `{
  _id,
  "title": coalesce(title[$locale], title.fr),
  "slug": slug.current,
  publishedAt,
  "excerpt": coalesce(excerpt[$locale], excerpt.fr),
  coverImage ${imageFragment}
}`;

// ---- Site settings / singletons ----------------------------------------

export async function getSiteSettings(locale: Locale = "fr"): Promise<SiteSettings | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "siteSettings"][0]{
      siteName,
      email,
      phone,
      instagram,
      address,
      socialLinks[]{ label, url },
      logo ${imageFragment},
      defaultSeo ${seoFragment}
    }`,
    { locale },
  );
}

/** `heroTitle`/`heroSubtitle`/`ctaLabel` sont des objets `{fr, en}` — voir getAbout() ci-dessus pour le mécanisme de repli. */
export async function getHome(locale: Locale = "fr"): Promise<Home | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "home"][0]{
      "heroTitle": coalesce(heroTitle[$locale], heroTitle.fr),
      "heroSubtitle": coalesce(heroSubtitle[$locale], heroSubtitle.fr),
      heroImage ${imageFragment},
      "featuredServices": featuredServices[]->${serviceSummaryFragment},
      "ctaLabel": coalesce(ctaLabel[$locale], ctaLabel.fr),
      ctaHref,
      seo ${seoFragment}
    }`,
    { locale },
  );
}

/**
 * `title`/`introduction`/`biography`/`engagementSyndical`/`qualifications`
 * sont des objets `{fr, en}` côté schéma (voir sanity/schemaTypes/objects/
 * locale*.ts) — résolus ici vers une simple chaîne/tableau de blocs selon
 * `locale`, avec repli sur le français si l'anglais n'est pas renseigné.
 * `seo` reste français uniquement pour l'instant (pas encore migré).
 */
export async function getAbout(locale: Locale = "fr"): Promise<About | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "about"][0]{
      "title": coalesce(title[$locale], title.fr),
      "introduction": coalesce(introduction[$locale], introduction.fr),
      portrait ${imageFragment},
      "biography": coalesce(biography[$locale], biography.fr),
      "engagementSyndical": coalesce(engagementSyndical[$locale], engagementSyndical.fr),
      "qualifications": qualifications[]{ "text": coalesce(@[$locale], fr) }.text,
      gallery[] ${imageFragment},
      seo ${seoFragment}
    }`,
    { locale },
  );
}

export async function getFaq(locale: Locale = "fr"): Promise<Faq | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "faq"][0]{
      "title": coalesce(title[$locale], title.fr),
      "intro": coalesce(intro[$locale], intro.fr),
      items[]{
        "question": coalesce(question[$locale], question.fr),
        "answer": coalesce(answer[$locale], answer.fr)
      },
      seo ${seoFragment}
    }`,
    { locale },
  );
}

// ---- Activités -----------------------------------------------------------

export async function getActivities(locale: Locale = "fr"): Promise<ActivitySummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity"] | order(order asc)${activitySummaryFragment}`,
    { locale },
  );
}

/** Comme getActivities(), avec la description complète — pour le bandeau "Nos activités" de l'accueil. */
export async function getActivitiesWithDescription(locale: Locale = "fr"): Promise<Activity[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity"] | order(order asc){
      _id,
      "title": coalesce(title[$locale], title.fr),
      "slug": slug.current,
      "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
      "description": coalesce(description[$locale], description.fr),
      minPrice,
      coverImage ${imageFragment},
      textureImage ${imageFragment},
      order
    }`,
    { locale },
  );
}

export async function getActivitySlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity" && defined(slug.current)].slug.current`,
  );
}

export async function getActivityBySlug(slug: string, locale: Locale = "fr"): Promise<Activity | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity" && slug.current == $slug][0]{
      _id,
      "title": coalesce(title[$locale], title.fr),
      "slug": slug.current,
      "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
      "description": coalesce(description[$locale], description.fr),
      minPrice,
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      order,
      seo ${seoFragment}
    }`,
    { slug, locale },
  );
}

// ---- Prestations -----------------------------------------------------------

export async function getServices(locale: Locale = "fr"): Promise<ServiceSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service"] | order(title.fr asc)${serviceSummaryFragment}`,
    { locale },
  );
}

export async function getServicesByActivity(
  activityId: string,
  locale: Locale = "fr",
): Promise<ServiceSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && activity._ref == $activityId] | order(title.fr asc)${serviceSummaryFragment}`,
    { activityId, locale },
  );
}

export async function getServiceSlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && defined(slug.current)].slug.current`,
  );
}

export async function getServiceBySlug(slug: string, locale: Locale = "fr"): Promise<Service | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && slug.current == $slug][0]{
      _id,
      "title": coalesce(title[$locale], title.fr),
      "slug": slug.current,
      "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
      "description": coalesce(description[$locale], description.fr),
      locations,
      difficulty,
      minGroupSize,
      maxGroupSize,
      minDurationDays,
      maxDurationDays,
      minIndividualPrice,
      minGroupPrice,
      "planning": coalesce(planning[$locale], planning.fr),
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      activity->${activityRefFragment},
      seo ${seoFragment}
    }`,
    { slug, locale },
  );
}

// ---- Sorties -----------------------------------------------------------

export async function getUpcomingSorties(locale: Locale = "fr"): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming"] | order(startDate asc)${sortieSummaryFragment}`,
    { locale },
  );
}

/** Sorties à venir de la même activité qu'une prestation — voir /prestations/[slug]. */
export async function getUpcomingSortiesByActivity(
  activityId: string,
  locale: Locale = "fr",
): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming" && activity._ref == $activityId] | order(startDate asc)${sortieSummaryFragment}`,
    { activityId, locale },
  );
}

/** Champs minimaux pour le flux iCalendar — voir src/pages/calendrier.ics.ts. */
/** Flux iCalendar non-localisé (une seule URL, pas de notion de langue) — titre toujours en français. */
export async function getUpcomingSortiesForFeed(): Promise<SortieFeedItem[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming"] | order(startDate asc){
      _id,
      "title": coalesce(title.fr, title),
      "slug": slug.current,
      location,
      startDate,
      endDate
    }`,
  );
}

/**
 * Participants des réservations payées, groupés par sortie via `sortieId`
 * — voir src/pages/calendrier.ics.ts (flux protégé par jeton, jamais
 * appelée sans authentification : ce sont des données personnelles).
 */
export async function getPaidBookingParticipantsForFeed(): Promise<BookingParticipantsFeedItem[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "booking" && status == "paid"]{
      "sortieId": sortie._ref,
      participants[]{ firstName, lastName, phone }
    }`,
  );
}

export async function getCompletedSorties(locale: Locale = "fr"): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "completed"] | order(startDate desc)${sortieSummaryFragment}`,
    { locale },
  );
}

export async function getSortieSlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && defined(slug.current)].slug.current`,
  );
}

/** Sorties pour lesquelles la page /reserver doit être générée — voir src/pages/aventures/sortie/[slug]/reserver.astro. */
export async function getBookableSortieSlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[
      _type == "sortie" &&
      status == "upcoming" &&
      bookingOpen == true &&
      defined(individualPrice) &&
      registeredCount < maxPlaces
    ].slug.current`,
  );
}

/** `activity.title` (référence) est résolu selon `locale` — le reste des champs de Sortie n'est pas encore bilingue. */
export async function getSortieBySlug(slug: string, locale: Locale = "fr"): Promise<Sortie | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && slug.current == $slug][0]{
      _id,
      "title": coalesce(title[$locale], title.fr),
      "slug": slug.current,
      status,
      startDate,
      endDate,
      location,
      difficulty,
      "shortDescription": coalesce(shortDescription[$locale], shortDescription.fr),
      "description": coalesce(description[$locale], description.fr),
      maxPlaces,
      registeredCount,
      featured,
      bookingOpen,
      individualPrice,
      minParticipantsForConfirmed,
      privateGroupPrice,
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      activity->${activityRefFragment},
      seo ${seoFragment}
    }`,
    { slug, locale },
  );
}

// ---- Articles -----------------------------------------------------------

export type ArticleSection = "aventures" | "boite-a-outils";

export async function getArticles(section: ArticleSection, locale: Locale = "fr"): Promise<ArticleSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && section == $section] | order(publishedAt desc)${articleSummaryFragment}`,
    { section, locale },
  );
}

export async function getArticleSlugs(section: ArticleSection): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && section == $section && defined(slug.current)].slug.current`,
    { section },
  );
}

export async function getArticleBySlug(slug: string, locale: Locale = "fr"): Promise<Article | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && slug.current == $slug][0]{
      _id,
      "title": coalesce(title[$locale], title.fr),
      "slug": slug.current,
      publishedAt,
      "excerpt": coalesce(excerpt[$locale], excerpt.fr),
      "content": coalesce(content[$locale], content.fr)[]{
        ...,
        _type == "imageWithAlt" => {
          "asset": asset->{ _id, url, metadata { dimensions } },
          alt,
          hotspot
        }
      },
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      seo ${seoFragment}
    }`,
    { slug, locale },
  );
}
