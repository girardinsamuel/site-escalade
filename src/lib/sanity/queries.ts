import { sanityClient } from "./client";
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

const seoFragment = /* groq */ `{
  metaTitle,
  metaDescription,
  socialImage ${imageFragment}
}`;

const activityRefFragment = /* groq */ `{
  _id,
  title,
  "slug": slug.current
}`;

const activitySummaryFragment = /* groq */ `{
  _id,
  title,
  "slug": slug.current,
  shortDescription,
  minPrice,
  coverImage ${imageFragment}
}`;

const serviceSummaryFragment = /* groq */ `{
  _id,
  title,
  "slug": slug.current,
  shortDescription,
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
  title,
  "slug": slug.current,
  status,
  startDate,
  endDate,
  location,
  difficulty,
  shortDescription,
  maxPlaces,
  registeredCount,
  featured,
  coverImage ${imageFragment},
  activity->${activityRefFragment}
}`;

const articleSummaryFragment = /* groq */ `{
  _id,
  title,
  "slug": slug.current,
  publishedAt,
  excerpt,
  coverImage ${imageFragment}
}`;

// ---- Site settings / singletons ----------------------------------------

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return sanityClient.fetch(/* groq */ `*[_type == "siteSettings"][0]{
      siteName,
      email,
      phone,
      instagram,
      address,
      socialLinks[]{ label, url },
      logo ${imageFragment},
      defaultSeo ${seoFragment}
    }`);
}

export async function getHome(): Promise<Home | null> {
  return sanityClient.fetch(/* groq */ `*[_type == "home"][0]{
      heroTitle,
      heroSubtitle,
      heroImage ${imageFragment},
      "featuredServices": featuredServices[]->${serviceSummaryFragment},
      ctaLabel,
      ctaHref,
      seo ${seoFragment}
    }`);
}

export async function getAbout(): Promise<About | null> {
  return sanityClient.fetch(/* groq */ `*[_type == "about"][0]{
      title,
      introduction,
      portrait ${imageFragment},
      biography,
      engagementSyndical,
      qualifications,
      gallery[] ${imageFragment},
      seo ${seoFragment}
    }`);
}

export async function getFaq(): Promise<Faq | null> {
  return sanityClient.fetch(/* groq */ `*[_type == "faq"][0]{
      title,
      intro,
      items[]{ question, answer },
      seo ${seoFragment}
    }`);
}

// ---- Activités -----------------------------------------------------------

export async function getActivities(): Promise<ActivitySummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity"] | order(order asc)${activitySummaryFragment}`,
  );
}

/** Comme getActivities(), avec la description complète — pour le bandeau "Nos activités" de l'accueil. */
export async function getActivitiesWithDescription(): Promise<Activity[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity"] | order(order asc){
      _id,
      title,
      "slug": slug.current,
      shortDescription,
      description,
      minPrice,
      coverImage ${imageFragment},
      textureImage ${imageFragment},
      order
    }`,
  );
}

export async function getActivitySlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity" && defined(slug.current)].slug.current`,
  );
}

export async function getActivityBySlug(slug: string): Promise<Activity | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "activity" && slug.current == $slug][0]{
      _id,
      title,
      "slug": slug.current,
      shortDescription,
      description,
      minPrice,
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      order,
      seo ${seoFragment}
    }`,
    { slug },
  );
}

// ---- Prestations -----------------------------------------------------------

export async function getServices(): Promise<ServiceSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service"] | order(title asc)${serviceSummaryFragment}`,
  );
}

export async function getServicesByActivity(activityId: string): Promise<ServiceSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && activity._ref == $activityId] | order(title asc)${serviceSummaryFragment}`,
    { activityId },
  );
}

export async function getServiceSlugs(): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && defined(slug.current)].slug.current`,
  );
}

export async function getServiceBySlug(slug: string): Promise<Service | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "service" && slug.current == $slug][0]{
      _id,
      title,
      "slug": slug.current,
      shortDescription,
      description,
      locations,
      difficulty,
      minGroupSize,
      maxGroupSize,
      minDurationDays,
      maxDurationDays,
      minIndividualPrice,
      minGroupPrice,
      planning,
      coverImage ${imageFragment},
      gallery[] ${imageFragment},
      activity->${activityRefFragment},
      seo ${seoFragment}
    }`,
    { slug },
  );
}

// ---- Sorties -----------------------------------------------------------

export async function getUpcomingSorties(): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming"] | order(startDate asc)${sortieSummaryFragment}`,
  );
}

/** Sorties à venir de la même activité qu'une prestation — voir /prestations/[slug]. */
export async function getUpcomingSortiesByActivity(activityId: string): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming" && activity._ref == $activityId] | order(startDate asc)${sortieSummaryFragment}`,
    { activityId },
  );
}

/** Champs minimaux pour le flux iCalendar — voir src/pages/calendrier.ics.ts. */
export async function getUpcomingSortiesForFeed(): Promise<SortieFeedItem[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "upcoming"] | order(startDate asc){
      _id,
      title,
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

export async function getCompletedSorties(): Promise<SortieSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && status == "completed"] | order(startDate desc)${sortieSummaryFragment}`,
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

export async function getSortieBySlug(slug: string): Promise<Sortie | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "sortie" && slug.current == $slug][0]{
      _id,
      title,
      "slug": slug.current,
      status,
      startDate,
      endDate,
      location,
      difficulty,
      shortDescription,
      description,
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
    { slug },
  );
}

// ---- Articles -----------------------------------------------------------

export type ArticleSection = "aventures" | "boite-a-outils";

export async function getArticles(section: ArticleSection): Promise<ArticleSummary[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && section == $section] | order(publishedAt desc)${articleSummaryFragment}`,
    { section },
  );
}

export async function getArticleSlugs(section: ArticleSection): Promise<string[]> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && section == $section && defined(slug.current)].slug.current`,
    { section },
  );
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  return sanityClient.fetch(
    /* groq */ `*[_type == "article" && slug.current == $slug][0]{
      _id,
      title,
      "slug": slug.current,
      publishedAt,
      excerpt,
      content[]{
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
    { slug },
  );
}
