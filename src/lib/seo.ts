import { socialImageUrl } from "./sanity/image";
import type { SanityImage, Seo } from "./sanity/types";

export interface ResolvedSeo {
  title: string;
  description?: string;
  imageUrl?: string;
}

interface ResolveSeoInput {
  /** Titre de secours si `seo.metaTitle` n'est pas renseigné. */
  fallbackTitle: string;
  /** Description de secours si `seo.metaDescription` n'est pas renseigné. */
  fallbackDescription?: string;
  /** Image de secours si `seo.socialImage` n'est pas renseigné. */
  fallbackImage?: SanityImage;
  seo?: Seo;
  defaultSeo?: Seo;
}

/**
 * Résout les métadonnées SEO d'une page : priorité au SEO propre à la page,
 * puis au SEO par défaut du site, puis à des valeurs de secours (titre de
 * page, description courte, image de couverture).
 */
export function resolveSeo({
  fallbackTitle,
  fallbackDescription,
  fallbackImage,
  seo,
  defaultSeo,
}: ResolveSeoInput): ResolvedSeo {
  const title = seo?.metaTitle || defaultSeo?.metaTitle || fallbackTitle;
  const description = seo?.metaDescription || defaultSeo?.metaDescription || fallbackDescription;
  const image = seo?.socialImage || defaultSeo?.socialImage || fallbackImage;

  return {
    title,
    description,
    imageUrl: image ? socialImageUrl(image) : undefined,
  };
}
