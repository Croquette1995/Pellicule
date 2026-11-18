import { WatchContext } from '@models/entities/watch-log.entity';

export interface WatchContextMeta {
  value: WatchContext;
  label: string;
  icon: string;
  shortLabel: string;
}

export const WATCH_CONTEXT_OPTIONS: readonly WatchContextMeta[] = [
  { value: 'cinema', label: 'En salle', shortLabel: 'Salle', icon: 'fa-solid fa-ticket' },
  { value: 'home', label: 'À domicile', shortLabel: 'Domicile', icon: 'fa-solid fa-house' },
  { value: 'festival', label: 'Festival', shortLabel: 'Festival', icon: 'fa-solid fa-award' },
  { value: 'other', label: 'Autre', shortLabel: 'Autre', icon: 'fa-solid fa-film' },
];

export const MONTH_SHORT_LABELS_FR = [
  'JAN',
  'FÉV',
  'MAR',
  'AVR',
  'MAI',
  'JUN',
  'JUL',
  'AOÛ',
  'SEP',
  'OCT',
  'NOV',
  'DÉC',
];

const CONTEXT_MAP = new Map<WatchContext, WatchContextMeta>(
  WATCH_CONTEXT_OPTIONS.map((option) => [option.value, option])
);

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
});

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
});

/**
 * Parse une chaîne YYYY-MM-DD en Date locale (sans décalage UTC).
 */
export function parseIsoDateLocal(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatIsoDateFr(isoDate: string): string {
  const parsed = parseIsoDateLocal(isoDate);
  if (!parsed) return isoDate;
  return FULL_DATE_FORMATTER.format(parsed);
}

export function formatMonthYearFr(isoDate: string): string {
  const parsed = parseIsoDateLocal(isoDate);
  if (!parsed) return isoDate.slice(0, 7);
  const formatted = MONTH_YEAR_FORMATTER.format(parsed);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatWeekdayShortFr(isoDate: string): string {
  const parsed = parseIsoDateLocal(isoDate);
  if (!parsed) return '';
  return WEEKDAY_FORMATTER.format(parsed).replace('.', '').toUpperCase();
}

export function getWatchContextMeta(context?: WatchContext): WatchContextMeta {
  return CONTEXT_MAP.get(context ?? 'other') ?? WATCH_CONTEXT_OPTIONS[3];
}
