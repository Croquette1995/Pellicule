import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import Fuse from 'fuse.js';
import { GenreEntity } from '@models/entities/genre.entity';
import { MovieEntity } from '@models/entities/movie.entity';
import { WatchContext, WatchLogEntity } from '@models/entities/watch-log.entity';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { sortWatchLogsDesc, WatchLogRepository } from '../../repositories/watch-log.repository';
import {
  formatIsoDateFr,
  formatMonthYearFr,
  formatWeekdayShortFr,
  getWatchContextMeta,
  MONTH_SHORT_LABELS_FR,
  parseIsoDateLocal,
  WatchContextMeta,
} from '../../utils/date.utils';

export interface DiaryEntryViewModel {
  id: string;
  log: WatchLogEntity;
  tmdbId: number;
  title: string;
  releaseYear: string;
  posterUrl: string | null;
  genres: string[];
  year: number;
  month: number; // 0..11
  dayOfMonth: string;
  weekdayShort: string;
  formattedDate: string;
  monthYearKey: string;
  monthYearLabel: string;
  contextMeta: WatchContextMeta;
}

export interface DiaryMonthGroup {
  key: string;
  label: string;
  year: number;
  month: number;
  entries: DiaryEntryViewModel[];
}

export interface DiaryStats {
  totalLogs: number;
  filteredLogs: number;
  uniqueFilms: number;
  rewatchCount: number;
  cinemaCount: number;
  averageRating: number | null;
}

@Injectable()
export class DiaryManager {
  private readonly watchLogRepo = inject(WatchLogRepository);
  private readonly movieRepo = inject(MovieRepository);
  private readonly movieService = inject(MovieService);
  private readonly tmdbApi = inject(TmdbApi);
  private readonly toast = inject(ToastService);

  // ============ FILTRES & ÉTAT LOCAL ============
  readonly searchTerm = signal<string>('');
  readonly selectedYear = signal<number | null>(null);
  readonly selectedMonth = signal<number | null>(null);
  readonly selectedContext = signal<'all' | WatchContext>('all');
  readonly rewatchOnly = signal<boolean>(false);

  readonly editingEntry = signal<DiaryEntryViewModel | null>(null);
  readonly logPendingDelete = signal<DiaryEntryViewModel | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);

  // ============ SOURCES DEXIE RÉACTIVES ============
  readonly allLogs = toSignal(this.watchLogRepo.getAllLogs$(), {
    initialValue: [] as WatchLogEntity[],
  });

  readonly allMovies = toSignal(this.movieRepo.getAllMovies$(), {
    initialValue: [] as MovieEntity[],
  });

  private readonly allGenresRaw = toSignal(this.movieRepo.getAllGenres$(), {
    initialValue: [] as GenreEntity[],
  });

  // ============ MAPS DE JOINTURE ============
  readonly movieMap = computed(() => {
    const map = new Map<number, MovieEntity>();
    for (const movie of this.allMovies()) {
      map.set(movie.tmdbId, movie);
    }
    return map;
  });

  readonly genresMap = computed(() => {
    const map = new Map<number, string>();
    for (const genre of this.allGenresRaw()) {
      map.set(genre.tmdbId, genre.name);
    }
    return map;
  });

  // ============ MODÈLES ENRICHIS & FILTRÉS ============
  readonly enrichedEntries = computed<DiaryEntryViewModel[]>(() => {
    const sorted = sortWatchLogsDesc(this.allLogs());
    const movies = this.movieMap();
    const genres = this.genresMap();

    return sorted.map((log) => {
      const movie = movies.get(log.tmdbId);
      const parsed = parseIsoDateLocal(log.watchedAt);
      const year = parsed ? parsed.getFullYear() : Number(log.watchedAt.slice(0, 4)) || 0;
      const month = parsed ? parsed.getMonth() : Math.max(0, Number(log.watchedAt.slice(5, 7)) - 1);
      const dayOfMonth = parsed
        ? String(parsed.getDate()).padStart(2, '0')
        : log.watchedAt.slice(8, 10) || '--';

      return {
        id: log.id ?? `${log.tmdbId}-${log.watchedAt}`,
        log,
        tmdbId: log.tmdbId,
        title: movie?.title ?? `Film #${log.tmdbId}`,
        releaseYear: movie?.release_date ? movie.release_date.slice(0, 4) : '',
        posterUrl: movie ? this.tmdbApi.getPosterUrl(movie.poster_path, 'w185') : null,
        genres: (movie?.genreIds ?? [])
          .map((id) => genres.get(id))
          .filter((name): name is string => !!name),
        year,
        month,
        dayOfMonth,
        weekdayShort: formatWeekdayShortFr(log.watchedAt),
        formattedDate: formatIsoDateFr(log.watchedAt),
        monthYearKey: `${year}-${String(month + 1).padStart(2, '0')}`,
        monthYearLabel: formatMonthYearFr(log.watchedAt),
        contextMeta: getWatchContextMeta(log.context),
      };
    });
  });

  readonly availableYears = computed<number[]>(() => {
    const years = new Set<number>();
    for (const entry of this.enrichedEntries()) {
      if (entry.year > 0) {
        years.add(entry.year);
      }
    }
    return [...years].sort((a, b) => b - a);
  });

  readonly filteredEntries = computed<DiaryEntryViewModel[]>(() => {
    let list = this.enrichedEntries();
    const year = this.selectedYear();
    const month = this.selectedMonth();
    const context = this.selectedContext();
    const onlyRewatch = this.rewatchOnly();
    const term = this.searchTerm().trim();

    if (year !== null) {
      list = list.filter((entry) => entry.year === year);
    }

    if (month !== null) {
      list = list.filter((entry) => entry.month === month);
    }

    if (context !== 'all') {
      list = list.filter((entry) => (entry.log.context ?? 'other') === context);
    }

    if (onlyRewatch) {
      list = list.filter((entry) => entry.log.isRewatch);
    }

    if (!term) return list;

    const fuse = new Fuse(list, {
      keys: ['title', 'log.review', 'log.favoriteQuote'],
      threshold: 0.35,
      ignoreLocation: true,
    });
    return fuse.search(term).map((res) => res.item);
  });

  readonly groupedMonths = computed<DiaryMonthGroup[]>(() => {
    const groups: DiaryMonthGroup[] = [];
    const byKey = new Map<string, DiaryMonthGroup>();

    for (const entry of this.filteredEntries()) {
      let group = byKey.get(entry.monthYearKey);
      if (!group) {
        group = {
          key: entry.monthYearKey,
          label: entry.monthYearLabel,
          year: entry.year,
          month: entry.month,
          entries: [],
        };
        byKey.set(entry.monthYearKey, group);
        groups.push(group);
      }
      group.entries.push(entry);
    }

    return groups;
  });

  readonly stats = computed<DiaryStats>(() => {
    const entries = this.filteredEntries();
    const uniqueIds = new Set<number>();
    let rewatchCount = 0;
    let cinemaCount = 0;
    let ratingSum = 0;
    let ratedCount = 0;

    for (const entry of entries) {
      uniqueIds.add(entry.tmdbId);
      if (entry.log.isRewatch) rewatchCount++;
      if (entry.log.context === 'cinema') cinemaCount++;
      if (entry.log.rating !== null) {
        ratingSum += entry.log.rating;
        ratedCount++;
      }
    }

    return {
      totalLogs: this.allLogs().length,
      filteredLogs: entries.length,
      uniqueFilms: uniqueIds.size,
      rewatchCount,
      cinemaCount,
      averageRating:
        ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null,
    };
  });

  readonly timelineYear = computed<number>(
    () => this.selectedYear() ?? this.availableYears()[0] ?? new Date().getFullYear()
  );

  readonly activeMonthsInTimelineYear = computed<number[]>(() => {
    const targetYear = this.timelineYear();
    const months = new Set<number>();
    for (const entry of this.enrichedEntries()) {
      if (entry.year === targetYear) {
        months.add(entry.month);
      }
    }
    return [...months].sort((a, b) => a - b);
  });

  readonly timelineCounterLabel = computed<string>(() => {
    const year = this.timelineYear();
    const count = this.enrichedEntries().filter((e) => e.year === year).length;
    return `${count} ${count > 1 ? 'SÉANCES' : 'SÉANCE'} EN ${year}`;
  });

  readonly monthLabels = MONTH_SHORT_LABELS_FR;

  readonly activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm().trim()) count++;
    if (this.selectedYear() !== null) count++;
    if (this.selectedMonth() !== null) count++;
    if (this.selectedContext() !== 'all') count++;
    if (this.rewatchOnly()) count++;
    return count;
  });

  readonly vm = computed(() => ({
    groups: this.groupedMonths(),
    availableYears: this.availableYears(),
    stats: this.stats(),
    selectedYear: this.selectedYear(),
    selectedMonth: this.selectedMonth(),
    selectedContext: this.selectedContext(),
    rewatchOnly: this.rewatchOnly(),
    searchTerm: this.searchTerm(),
    activeFiltersCount: this.activeFiltersCount(),
    timelineYear: this.timelineYear(),
    activeMonthsInTimelineYear: this.activeMonthsInTimelineYear(),
    timelineCounterLabel: this.timelineCounterLabel(),
  }));

  // ============ ACTIONS UTILISATEUR ============
  setSearch(term: string): void {
    this.searchTerm.set(term);
  }

  setYear(year: number | null): void {
    this.selectedYear.set(year);
  }

  toggleMonth(monthIndex: number): void {
    if (this.selectedMonth() === monthIndex) {
      this.selectedMonth.set(null);
      return;
    }
    if (this.selectedYear() === null) {
      this.selectedYear.set(this.timelineYear());
    }
    this.selectedMonth.set(monthIndex);
  }

  setContext(context: 'all' | WatchContext): void {
    this.selectedContext.set(context);
  }

  toggleRewatchOnly(): void {
    this.rewatchOnly.update((v) => !v);
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedYear.set(null);
    this.selectedMonth.set(null);
    this.selectedContext.set('all');
    this.rewatchOnly.set(false);
  }

  navigateToMovie(tmdbId: number): void {
    this.movieService.navigateToMovie(tmdbId);
  }

  openEditModal(entry: DiaryEntryViewModel): void {
    this.editingEntry.set(entry);
  }

  closeEditModal(): void {
    if (this.isSaving()) return;
    this.editingEntry.set(null);
  }

  async saveEdit(changes: Omit<WatchLogEntity, 'id' | 'tmdbId' | 'createdAt'>): Promise<void> {
    const entry = this.editingEntry();
    if (!entry?.log.id || this.isSaving()) return;

    this.isSaving.set(true);
    try {
      await this.movieService.updateWatchLog(entry.log.id, changes);
      this.editingEntry.set(null);
    } catch {
      this.toast.show(
        'Erreur',
        'Impossible de mettre à jour cette fiche de visionnage.',
        'JOURNAL',
        'error'
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  requestDelete(entry: DiaryEntryViewModel): void {
    this.logPendingDelete.set(entry);
  }

  cancelDelete(): void {
    if (this.isDeleting()) return;
    this.logPendingDelete.set(null);
  }

  async confirmDelete(): Promise<void> {
    const entry = this.logPendingDelete();
    if (!entry?.log.id || this.isDeleting()) return;

    this.isDeleting.set(true);
    try {
      await this.movieService.deleteWatchLog(entry.log.id);
      this.logPendingDelete.set(null);
    } catch {
      this.toast.show(
        'Erreur',
        'Impossible de supprimer cette entrée du journal.',
        'JOURNAL',
        'error'
      );
    } finally {
      this.isDeleting.set(false);
    }
  }
}
