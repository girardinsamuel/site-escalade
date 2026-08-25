import { useCallback, useEffect, useRef, useState } from "react";

import { t, type Locale } from "@/lib/i18n";

/**
 * Lightbox léger, sans dépendance externe. Fonctionne par délégation
 * d'événements sur tout élément `[data-lightbox]` présent sur la page — les
 * vignettes (voir `Gallery.astro`) restent de vraies `<img>` statiques,
 * seule l'ouverture en grand est gérée ici. Un seul overlay est monté même
 * si plusieurs galeries sont présentes sur la page.
 */

interface Slide {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
}

interface Props {
  locale: Locale;
}

declare global {
  interface Window {
    __lightboxMounted?: boolean;
  }
}

function readSlide(el: Element): Slide {
  const target = el as HTMLElement;
  return {
    src: target.dataset.fullSrc ?? "",
    srcset: target.dataset.fullSrcset ?? "",
    width: Number(target.dataset.width ?? 0),
    height: Number(target.dataset.height ?? 0),
    alt: target.dataset.alt ?? "",
  };
}

export default function Lightbox({ locale }: Props) {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const alreadyMounted = useRef(typeof window !== "undefined" && window.__lightboxMounted);

  useEffect(() => {
    if (alreadyMounted.current) return;
    window.__lightboxMounted = true;

    const handleClick = (event: MouseEvent) => {
      const trigger = (event.target as HTMLElement).closest<HTMLElement>("[data-lightbox]");
      if (!trigger) return;

      const items = Array.from(document.querySelectorAll<HTMLElement>("[data-lightbox]"));
      const clickedIndex = items.indexOf(trigger);
      triggerRef.current = trigger;
      setSlides(items.map(readSlide));
      setIndex(clickedIndex);
    };

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      window.__lightboxMounted = false;
    };
  }, []);

  const close = useCallback(() => {
    setIndex(null);
    triggerRef.current?.focus();
  }, []);

  const next = useCallback(() => {
    setIndex((current) => (current === null ? null : (current + 1) % slides.length));
  }, [slides.length]);

  const prev = useCallback(() => {
    setIndex((current) =>
      current === null ? null : (current - 1 + slides.length) % slides.length,
    );
  }, [slides.length]);

  useEffect(() => {
    if (index === null) return;
    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") prev();
    };

    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [index, close, next, prev]);

  if (alreadyMounted.current || index === null) return null;

  const slide = slides[index];
  if (!slide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={slide.alt}
      className="bg-ink/95 fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <button
        ref={closeButtonRef}
        type="button"
        onClick={close}
        className="text-paper hover:bg-paper/10 focus-visible:outline-paper absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2"
      >
        <span className="sr-only">{t("lightbox.fermer", locale)}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {slides.length > 1 && (
        <button
          type="button"
          onClick={prev}
          className="text-paper hover:bg-paper/10 focus-visible:outline-paper absolute left-2 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 sm:left-4"
        >
          <span className="sr-only">{t("lightbox.photo_precedente", locale)}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      )}

      <img
        src={slide.src}
        srcSet={slide.srcset}
        sizes="90vw"
        width={slide.width}
        height={slide.height}
        alt={slide.alt}
        className="max-h-[85vh] max-w-full rounded-md object-contain"
      />

      {slides.length > 1 && (
        <button
          type="button"
          onClick={next}
          className="text-paper hover:bg-paper/10 focus-visible:outline-paper absolute right-2 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 sm:right-4"
        >
          <span className="sr-only">{t("lightbox.photo_suivante", locale)}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
