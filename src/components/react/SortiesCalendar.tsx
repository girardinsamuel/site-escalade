import { getRelativeLocaleUrl } from "astro:i18n";
import { useEffect, useMemo, useRef, useState } from "react";

import { expandDateRange, getMonthGrid, type CalendarDay } from "@/lib/calendar";
import { formatDateRange } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { formatRemainingPlaces, getDifficultyLabel } from "@/lib/sortie";
import type { Difficulty } from "@/lib/sanity/types";

/**
 * Calendrier sur deux mois (courant + suivant par défaut), navigable dans le
 * temps sans limite — aucun mois n'est codé en dur, la grille est calculée
 * à la volée (voir src/lib/calendar.ts). Les jours contenant une sortie
 * programmée sont marqués (turquoise = places dispo, rouge = complet) ;
 * cliquer dessus ouvre un popover avec un résumé et les actions.
 */

interface SortieEvent {
  slug: string;
  title: string;
  startDate: string;
  endDate?: string;
  location: string;
  difficulty: Difficulty;
  remainingPlaces: number;
  full: boolean;
  imageUrl: string;
  imageAlt: string;
}

interface Props {
  sorties: SortieEvent[];
  locale: Locale;
}

interface PopoverPosition {
  top: number;
  left: number;
  openUpward: boolean;
}

const WEEKDAYS: Record<Locale, string[]> = {
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
};

const INTL_LOCALE: Record<Locale, string> = { fr: "fr-FR", en: "en-US" };

function monthLabel(year: number, month: number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { month: "long", year: "numeric" }).format(
    new Date(year, month, 1),
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
}

function MonthGrid({
  year,
  month,
  today,
  eventsByDay,
  selectedIso,
  onDayClick,
  locale,
  className = "",
}: {
  year: number;
  month: number;
  today: Date;
  eventsByDay: Map<string, SortieEvent[]>;
  selectedIso: string | null;
  onDayClick: (iso: string, target: HTMLButtonElement) => void;
  locale: Locale;
  className?: string;
}) {
  const days = useMemo<CalendarDay[]>(() => getMonthGrid(year, month, today), [year, month, today]);

  return (
    <section className={className}>
      <h3 className="text-ink text-center text-sm font-semibold capitalize">{monthLabel(year, month, locale)}</h3>
      <div className="text-stone-500 mt-3 grid grid-cols-7 text-center text-xs">
        {WEEKDAYS[locale].map((label, i) => (
          <div key={i}>{label}</div>
        ))}
      </div>
      <div className="ring-stone-200 isolate mt-1.5 grid grid-cols-7 gap-px overflow-hidden rounded-2xl bg-stone-200 ring-1">
        {days.map((day) => {
          const events = eventsByDay.get(day.iso);
          const hasEvent = Boolean(events && events.length > 0);
          const allFull = hasEvent && events!.every((e) => e.full);

          return (
            <button
              key={day.iso}
              type="button"
              disabled={!hasEvent}
              onClick={(e) => onDayClick(day.iso, e.currentTarget)}
              aria-label={hasEvent ? `${day.dayOfMonth} — ${events!.map((e) => e.title).join(", ")}` : undefined}
              aria-expanded={hasEvent ? selectedIso === day.iso : undefined}
              className={[
                "bg-paper relative flex h-10 flex-col items-center justify-center text-sm",
                day.isCurrentMonth ? "text-ink" : "text-stone-400",
                hasEvent ? "hover:bg-paper-dim cursor-pointer" : "cursor-default",
                selectedIso === day.iso ? "bg-paper-dim" : "",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-full",
                  day.isToday ? "bg-ink text-paper font-semibold" : "",
                ].join(" ")}
              >
                {day.dayOfMonth}
              </span>
              {hasEvent && (
                <span
                  aria-hidden="true"
                  className={["absolute bottom-1 h-1.5 w-1.5 rounded-full", allFull ? "bg-red-600" : "bg-teal-500"].join(
                    " ",
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SortiePopoverCard({ sortie, locale }: { sortie: SortieEvent; locale: Locale }) {
  return (
    <div className="flex gap-3 p-3">
      <img
        src={sortie.imageUrl}
        alt={sortie.imageAlt}
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded-xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="font-display text-ink truncate text-sm font-medium leading-snug">{sortie.title}</p>
        <p className="text-stone-500 mt-0.5 text-xs">
          {formatDateRange(sortie.startDate, sortie.endDate, locale)} · {sortie.location}
        </p>
        <p className="text-stone-500 mt-0.5 text-xs">{getDifficultyLabel(sortie.difficulty, locale)}</p>
        <p className={["mt-1 text-xs font-semibold", sortie.full ? "text-red-600" : "text-teal-600"].join(" ")}>
          {formatRemainingPlaces(sortie.remainingPlaces, locale)}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <a
            href={getRelativeLocaleUrl(locale, `/aventures/sortie/${sortie.slug}`)}
            className="text-ink border-ink/15 hover:border-ink rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            {t("calendar.plus_infos", locale)}
          </a>
          <a
            href={getRelativeLocaleUrl(locale, `/contact?sujet=${encodeURIComponent(sortie.title)}`)}
            className="bg-coral-500 text-paper hover:bg-coral-600 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            {t("sortie.reserver", locale)}
          </a>
        </div>
      </div>
    </div>
  );
}

export default function SortiesCalendar({ sorties, locale }: Props) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [popoverPos, setPopoverPos] = useState<PopoverPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, SortieEvent[]>();
    for (const sortie of sorties) {
      for (const iso of expandDateRange(sortie.startDate, sortie.endDate)) {
        const list = map.get(iso) ?? [];
        list.push(sortie);
        map.set(iso, list);
      }
    }
    return map;
  }, [sorties]);

  function closePopover() {
    setSelectedIso(null);
    setPopoverPos(null);
  }

  function shiftMonths(delta: number) {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
    closePopover();
  }

  function goToToday() {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    closePopover();
  }

  function handleDayClick(iso: string, target: HTMLButtonElement) {
    if (selectedIso === iso) {
      closePopover();
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    const cellRect = target.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const openUpward = cellRect.bottom + 220 > window.innerHeight;

    setSelectedIso(iso);
    setPopoverPos({
      top: openUpward
        ? cellRect.top - containerRect.top - 8
        : cellRect.bottom - containerRect.top + 8,
      left: Math.min(
        Math.max(cellRect.left - containerRect.left + cellRect.width / 2, 160),
        containerRect.width - 160,
      ),
      openUpward,
    });
  }

  useEffect(() => {
    if (!selectedIso) return;

    function handlePointerDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) return;
      const popover = document.getElementById("sortie-popover");
      if (popover && !popover.contains(e.target as Node) && !(e.target as HTMLElement).closest("button[aria-expanded]")) {
        closePopover();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closePopover();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedIso]);

  const isCurrentPeriod = cursor.getFullYear() === today.getFullYear() && cursor.getMonth() === today.getMonth();
  const selectedEvents = selectedIso ? (eventsByDay.get(selectedIso) ?? []) : [];

  const months = [0, 1].map((offset) => {
    const date = new Date(cursor.getFullYear(), cursor.getMonth() + offset, 1);
    return { year: date.getFullYear(), month: date.getMonth() };
  });

  return (
    <div ref={containerRef} className="relative">
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-left">
        {/* Sur mobile, le mois affiché est déjà répété dans l'en-tête de la grille (MonthGrid) — inutile ici. */}
        <p className="font-display text-ink hidden text-lg capitalize sm:block">
          {monthLabel(months[0].year, months[0].month, locale)} — {monthLabel(months[1].year, months[1].month, locale)}
        </p>

        <div className="flex w-full items-center sm:w-auto">
          {!isCurrentPeriod && (
            <button
              type="button"
              onClick={goToToday}
              className="text-ink border-ink/15 hover:border-coral-500 hover:text-coral-600 hidden h-9 items-center rounded-full border-2 px-4 text-sm font-medium transition-colors sm:mr-2 sm:inline-flex"
            >
              {t("calendar.aujourdhui", locale)}
            </button>
          )}
          <button
            type="button"
            onClick={() => shiftMonths(-1)}
            aria-label={t("calendar.mois_precedent", locale)}
            className="bg-coral-500 text-paper hover:bg-coral-600 mr-2 flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-3 transition-colors sm:mr-1 sm:h-9 sm:w-9 sm:flex-none sm:p-0"
          >
            <ChevronIcon direction="left" />
            <span className="text-sm font-medium sm:hidden">{t("calendar.mois_precedent", locale)}</span>
          </button>
          <button
            type="button"
            onClick={() => shiftMonths(1)}
            aria-label={t("calendar.mois_suivant", locale)}
            className="bg-coral-500 text-paper hover:bg-coral-600 flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-3 transition-colors sm:h-9 sm:w-9 sm:flex-none sm:p-0"
          >
            <span className="text-sm font-medium sm:hidden">{t("calendar.mois_suivant", locale)}</span>
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-x-6 gap-y-6 sm:grid-cols-2">
        {months.map(({ year, month }, index) => (
          <MonthGrid
            key={`${year}-${month}`}
            year={year}
            month={month}
            today={today}
            eventsByDay={eventsByDay}
            selectedIso={selectedIso}
            onDayClick={handleDayClick}
            locale={locale}
            // Un seul mois affiché sur mobile (le courant) — les deux dès `sm:`.
            className={index === 1 ? "hidden sm:block" : ""}
          />
        ))}
      </div>

      {selectedIso && popoverPos && selectedEvents.length > 0 && (
        <div
          id="sortie-popover"
          role="dialog"
          aria-label={t("calendar.detail_sortie", locale)}
          className="bg-paper ring-black/5 absolute z-20 w-72 divide-y divide-stone-100 rounded-2xl shadow-xl ring-1"
          style={{
            top: popoverPos.top,
            left: popoverPos.left,
            transform: `translate(-50%, ${popoverPos.openUpward ? "-100%" : "0"})`,
          }}
        >
          {selectedEvents.map((sortie) => (
            <SortiePopoverCard key={sortie.slug} sortie={sortie} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
