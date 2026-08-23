import type { PortableTextBlock } from "@portabletext/types";

/**
 * Types de domaine correspondant exactement aux projections GROQ définies
 * dans `queries.ts`. Les tenir synchronisés évite les `any` côté frontend.
 */

export interface SanityImage {
  asset: {
    _id: string;
    url: string;
    metadata: {
      dimensions: { width: number; height: number };
    };
  };
  alt: string;
  hotspot?: { x: number; y: number };
}

export interface Seo {
  metaTitle?: string;
  metaDescription?: string;
  socialImage?: SanityImage;
}

export type SortieStatus = "upcoming" | "completed" | "cancelled";
export type Difficulty = "beginner" | "confirmed";

export interface ActivityRef {
  _id: string;
  title: string;
  slug: string;
}

export interface ActivitySummary {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  minPrice?: number;
  coverImage: SanityImage;
}

export interface Activity extends ActivitySummary {
  description?: PortableTextBlock[];
  gallery?: SanityImage[];
  /** Fond texturé (expérimental) du bandeau "Nos activités" de l'accueil — voir ActivityBand.astro. */
  textureImage?: SanityImage;
  order: number;
  seo?: Seo;
}

export interface ServiceSummary {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  locations: string[];
  difficulty: Difficulty;
  minGroupSize?: number;
  maxGroupSize?: number;
  minDurationDays?: number;
  maxDurationDays?: number;
  minIndividualPrice?: number;
  minGroupPrice?: number;
  coverImage: SanityImage;
  activity: ActivityRef;
}

export interface Service extends ServiceSummary {
  description?: PortableTextBlock[];
  planning?: PortableTextBlock[];
  gallery?: SanityImage[];
  seo?: Seo;
}

export interface SortieSummary {
  _id: string;
  title: string;
  slug: string;
  status: SortieStatus;
  startDate: string;
  endDate?: string;
  location: string;
  difficulty: Difficulty;
  shortDescription: string;
  maxPlaces: number;
  registeredCount: number;
  coverImage: SanityImage;
  activity: ActivityRef;
  featured: boolean;
}

export interface Sortie extends SortieSummary {
  description?: PortableTextBlock[];
  gallery?: SanityImage[];
  seo?: Seo;
  bookingOpen: boolean;
  individualPrice?: number;
  minParticipantsForConfirmed?: number;
  privateGroupPrice?: number;
}

/** Champs minimaux pour le flux iCalendar — voir src/pages/calendrier.ics.ts. */
export interface SortieFeedItem {
  _id: string;
  title: string;
  slug: string;
  location: string;
  startDate: string;
  endDate?: string;
}

export interface FeedParticipant {
  firstName: string;
  lastName: string;
  phone?: string;
}

/**
 * Participants d'une réservation payée, pour l'inclusion (protégée par
 * jeton) dans le flux iCalendar — voir src/pages/calendrier.ics.ts.
 */
export interface BookingParticipantsFeedItem {
  sortieId: string;
  participants: FeedParticipant[];
}

export interface ArticleSummary {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  excerpt: string;
  coverImage: SanityImage;
}

export interface Article extends ArticleSummary {
  content: PortableTextBlock[];
  gallery?: SanityImage[];
  seo?: Seo;
}

export interface Home {
  heroTitle: string;
  heroSubtitle?: string;
  heroImage: SanityImage;
  featuredServices: ServiceSummary[];
  ctaLabel?: string;
  ctaHref?: string;
  seo?: Seo;
}

export interface About {
  title: string;
  introduction?: string;
  portrait: SanityImage;
  biography?: PortableTextBlock[];
  engagementSyndical?: PortableTextBlock[];
  qualifications?: string[];
  gallery?: SanityImage[];
  seo?: Seo;
}

export interface FaqItem {
  question: string;
  answer: PortableTextBlock[];
}

export interface Faq {
  title: string;
  intro?: string;
  items: FaqItem[];
  seo?: Seo;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  siteName: string;
  email: string;
  phone?: string;
  instagram?: string;
  address?: string;
  socialLinks?: SocialLink[];
  logo?: SanityImage;
  defaultSeo?: Seo;
}
