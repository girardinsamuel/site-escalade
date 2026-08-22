import { createImageUrlBuilder } from "@sanity/image-url";
import type { ImageUrlBuilder, SanityImageSource } from "@sanity/image-url";

import { sanityClient } from "./client";

const builder = createImageUrlBuilder(sanityClient);

/** Construit une URL d'image Sanity (point de départ pour chaîner .width()/.height()/...). */
export function urlFor(source: SanityImageSource): ImageUrlBuilder {
  return builder.image(source).auto("format").fit("max");
}

/** Largeurs générées pour le `srcset` responsive — couvre mobile → grand écran. */
const RESPONSIVE_WIDTHS = [400, 640, 800, 1000, 1200, 1600, 2000] as const;

interface ResponsiveImage {
  src: string;
  srcset: string;
  width: number;
  height: number;
}

/**
 * Génère une URL de base + un `srcset` responsive pour une image Sanity dont
 * on connaît les dimensions d'origine (via `image.asset.metadata.dimensions`).
 * `maxWidth` borne la plus grande taille réellement utile pour cet usage
 * (évite de générer/charger une image plus grande que nécessaire).
 */
export function buildResponsiveImage(
  source: SanityImageSource,
  aspectWidth: number,
  aspectHeight: number,
  maxWidth = 2000,
): ResponsiveImage {
  const widths = RESPONSIVE_WIDTHS.filter((w) => w <= maxWidth);
  const usableWidths = widths.length > 0 ? widths : [maxWidth];
  const ratio = aspectHeight / aspectWidth;

  const srcset = usableWidths
    .map(
      (w) =>
        `${urlFor(source)
          .width(w)
          .height(Math.round(w * ratio))
          .url()} ${w}w`,
    )
    .join(", ");

  const baseWidth = usableWidths[usableWidths.length - 1];

  return {
    src: urlFor(source)
      .width(baseWidth)
      .height(Math.round(baseWidth * ratio))
      .url(),
    srcset,
    width: baseWidth,
    height: Math.round(baseWidth * ratio),
  };
}

/** URL fixe 1200×630 pour les balises Open Graph / Twitter Card. */
export function socialImageUrl(source: SanityImageSource): string {
  return urlFor(source).width(1200).height(630).fit("crop").url();
}
