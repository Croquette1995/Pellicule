import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { GenreEntity } from '@models/entities/genre.entity';
import { MovieEntity } from '@models/entities/movie.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TmdbConfigService } from '@services/api/tmdb-config.service';
import { DemoService } from '@services/demo.service';
import { MovieService } from '@services/movie';
import { MovieRepository } from '../../repositories/movie.repository';
import { WatchLogRepository } from '../../repositories/watch-log.repository';
import { parseIsoDateLocal } from '../../utils/date.utils';

export type StatsPeriod = 'all' | 'this_year';

export const FALLBACK_RUNTIME_MINUTES = 115;
export const MIN_MOVIES_FOR_STATS = 3;
const CANONICAL_DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] as const;

export interface StatsCounters {
  totalMovies: number;
  ownedCount: number;
  watchedCount: number;
  ownedWatchedCount: number;
  watchlistCount: number;
  completionRate: number;
  totalMinutes: number;
  formattedHours: string;
  measuredRuntimeCount: number;
  estimatedRuntimeCount: number;
  watchLogsCount: number;
  cinemaLogsCount: number;
}

export interface DecadeBucket {
  key: string;
  label: string;
  count: number;
  barHeightPercent: number;
  sharePercent: number;
  isPeak: boolean;
}

export interface GenreStat {
  tmdbId: number;
  name: string;
  count: number;
  barWidthPercent: number;
  sharePercent: number;
  rank: number;
}

export interface TopRatedMovieItem {
  tmdbId: number;
  title: string;
  year: string;
  posterUrl: string | null;
  personalRating: number;
  tmdbRating: number | null;
  delta: number | null;
}

export interface ExigenceStats {
  ratedCount: number;
  personalAvg: number | null;
  tmdbAvg: number | null;
  delta: number | null;
  verdictLabel: string;
  verdictTone: 'strict' | 'balanced' | 'generous' | 'empty';
  topRatedMovies: TopRatedMovieItem[];
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function extractDateYear(value: Date | string | undefined | null): number | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getFullYear();
}

function extractWatchLogYear(watchedAt: string): number | null {
  const parsed = parseIsoDateLocal(watchedAt);
  if (parsed) return parsed.getFullYear();
  const match = /^(\d{4})/.exec(watchedAt.trim());
  return match ? Number(match[1]) : null;
}

function extractReleaseYear(releaseDate: string | undefined | null): number | null {
  if (!releaseDate) return null;
  const match = /^(\d{4})/.exec(releaseDate.trim());
  return match ? Number(match[1]) : null;
}

export function formatCinemaDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) {
    return '0 h';
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) {
    return `${hours} h`;
  }
  return `${hours} h ${String(minutes).padStart(2, '0')}`;
}

@Injectable()
export class StatsManager {
  private readonly movieRepo = inject(MovieRepository);
  private readonly watchLogRepo = inject(WatchLogRepository);
  private readonly movieService = inject(MovieService);
  private readonly tmdbApi = inject(TmdbApi);
  private readonly tmdbConfig = inject(TmdbConfigService);
  private readonly demoService = inject(DemoService);

  private backfillTriggered = false;

  // ============ ÉTAT LOCAL ============
  readonly period = signal<StatsPeriod>('all');
  readonly referenceYear = signal<number>(new Date().getFullYear());

  // ============ SOURCES DEXIE RÉACTIVES ============
  readonly allMovies = toSignal(this.movieRepo.getAllMovies$(), {
    initialValue: [] as MovieEntity[],
  });

  readonly allMetadata = toSignal(this.movieRepo.getAllMetadata$(), {
    initialValue: [] as UserMetadata[],
  });

  private readonly allGenresRaw = toSignal(this.movieRepo.getAllGenres$(), {
    initialValue: [] as GenreEntity[],
  });

  readonly allWatchLogs = toSignal(this.watchLogRepo.getAllLogs$(), {
    initialValue: [] as WatchLogEntity[],
  });

  // ============ MAPS DE JOINTURE ============
  readonly metadataMap = computed(() => {
    const map = new Map<number, UserMetadata>();
    for (const meta of this.allMetadata()) {
      map.set(meta.tmdbId, meta);
    }
    return map;
  });

  readonly genresMap = computed(() => {
    const map = new Map<number, string>();
    for (const genre of this.allGenresRaw()) {
      if (!map.has(genre.tmdbId)) {
        map.set(genre.tmdbId, genre.name);
      }
    }
    return map;
  });

  private readonly logsInPeriod = computed(() => {
    const logs = this.allWatchLogs();
    if (this.period() === 'all') {
      return logs;
    }
    const targetYear = this.referenceYear();
    return logs.filter((log) => extractWatchLogYear(log.watchedAt) === targetYear);
  });

  private readonly loggedTmdbIdsInPeriod = computed(() => {
    const ids = new Set<number>();
    for (const log of this.logsInPeriod()) {
      ids.add(log.tmdbId);
    }
    return ids;
  });

  // ============ PÉRIMÈTRE TEMPOREL FILTRÉ ============
  readonly filteredMovies = computed<MovieEntity[]>(() => {
    const movies = this.allMovies();
    if (this.period() === 'all') {
      return movies;
    }

    const targetYear = this.referenceYear();
    const metaMap = this.metadataMap();
    const loggedIds = this.loggedTmdbIdsInPeriod();

    return movies.filter((movie) => {
      if (loggedIds.has(movie.tmdbId)) {
        return true;
      }
      const meta = metaMap.get(movie.tmdbId);
      return extractDateYear(meta?.addedAt) === targetYear;
    });
  });

  // ============ COMPTEURS CLÉS ============
  readonly counters = computed<StatsCounters>(() => {
    const movies = this.filteredMovies();
    const metaMap = this.metadataMap();
    const loggedIds = this.loggedTmdbIdsInPeriod();
    const logs = this.logsInPeriod();
    const isYearFilter = this.period() === 'this_year';
    const targetYear = this.referenceYear();

    let ownedCount = 0;
    let watchedCount = 0;
    let ownedWatchedCount = 0;
    let watchlistCount = 0;
    let totalMinutes = 0;
    let measuredRuntimeCount = 0;
    let estimatedRuntimeCount = 0;

    for (const movie of movies) {
      const meta = metaMap.get(movie.tmdbId);
      const isOwned = meta?.isOwned ?? false;
      const isWatchedInPeriod = isYearFilter
        ? loggedIds.has(movie.tmdbId) ||
          ((meta?.isWatched ?? false) && extractDateYear(meta?.addedAt) === targetYear)
        : (meta?.isWatched ?? false) || loggedIds.has(movie.tmdbId);

      if (isOwned) {
        ownedCount++;
      }
      if (isWatchedInPeriod) {
        watchedCount++;
        if (isOwned) {
          ownedWatchedCount++;
        }
        if (typeof movie.runtime === 'number' && movie.runtime > 0) {
          totalMinutes += movie.runtime;
          measuredRuntimeCount++;
        } else {
          totalMinutes += FALLBACK_RUNTIME_MINUTES;
          estimatedRuntimeCount++;
        }
      } else {
        watchlistCount++;
      }
    }

    const completionRate =
      ownedCount > 0 ? Math.round((ownedWatchedCount / ownedCount) * 100) : 0;

    return {
      totalMovies: movies.length,
      ownedCount,
      watchedCount,
      ownedWatchedCount,
      watchlistCount,
      completionRate,
      totalMinutes,
      formattedHours: formatCinemaDuration(totalMinutes),
      measuredRuntimeCount,
      estimatedRuntimeCount,
      watchLogsCount: logs.length,
      cinemaLogsCount: logs.filter((l) => l.context === 'cinema').length,
    };
  });

  // ============ RÉPARTITION PAR DÉCENNIE ============
  readonly decades = computed<DecadeBucket[]>(() => {
    const movies = this.filteredMovies();
    const counts = new Map<number, number>();
    let pre1950Count = 0;
    let datedCount = 0;

    for (const decade of CANONICAL_DECADES) {
      counts.set(decade, 0);
    }

    for (const movie of movies) {
      const year = extractReleaseYear(movie.release_date);
      if (year === null) continue;
      datedCount++;

      if (year < 1950) {
        pre1950Count++;
      } else {
        const decade = Math.min(2020, Math.floor(year / 10) * 10);
        counts.set(decade, (counts.get(decade) ?? 0) + 1);
      }
    }

    const rawBuckets: { key: string; label: string; count: number }[] = [];
    if (pre1950Count > 0) {
      rawBuckets.push({ key: 'pre-1950', label: '≤1940s', count: pre1950Count });
    }
    for (const decade of CANONICAL_DECADES) {
      rawBuckets.push({
        key: String(decade),
        label: `${decade}s`,
        count: counts.get(decade) ?? 0,
      });
    }

    const peakCount = Math.max(0, ...rawBuckets.map((b) => b.count));

    return rawBuckets.map((bucket) => ({
      key: bucket.key,
      label: bucket.label,
      count: bucket.count,
      barHeightPercent:
        peakCount > 0 && bucket.count > 0
          ? Math.max(10, Math.round((bucket.count / peakCount) * 100))
          : 0,
      sharePercent: datedCount > 0 ? Math.round((bucket.count / datedCount) * 100) : 0,
      isPeak: peakCount > 0 && bucket.count === peakCount,
    }));
  });

  // ============ TOP GENRES ============
  readonly topGenres = computed<GenreStat[]>(() => {
    const movies = this.filteredMovies();
    const gMap = this.genresMap();
    const counts = new Map<number, number>();

    for (const movie of movies) {
      const uniqueIds = new Set(movie.genreIds ?? []);
      for (const genreId of uniqueIds) {
        if (gMap.has(genreId)) {
          counts.set(genreId, (counts.get(genreId) ?? 0) + 1);
        }
      }
    }

    const sorted = [...counts.entries()]
      .map(([tmdbId, count]) => ({
        tmdbId,
        name: gMap.get(tmdbId) ?? `Genre #${tmdbId}`,
        count,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'))
      .slice(0, 8);

    const maxCount = sorted[0]?.count ?? 0;

    return sorted.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      barWidthPercent: maxCount > 0 ? Math.round((item.count / maxCount) * 100) : 0,
      sharePercent: movies.length > 0 ? Math.round((item.count / movies.length) * 100) : 0,
    }));
  });

  // ============ INDICE D'EXIGENCE CINÉPHILE ============
  readonly exigence = computed<ExigenceStats>(() => {
    const movies = this.filteredMovies();
    const metaMap = this.metadataMap();
    const logs = this.logsInPeriod();

    // Dernière note issue d'un WatchLog de la période en secours si personalRating est absent
    const latestLogRatingByTmdbId = new Map<number, number>();
    for (const log of logs) {
      if (log.rating !== null && !latestLogRatingByTmdbId.has(log.tmdbId)) {
        latestLogRatingByTmdbId.set(log.tmdbId, log.rating);
      }
    }

    const ratedEntries: {
      movie: MovieEntity;
      personalRating: number;
      tmdbRating: number | null;
    }[] = [];

    for (const movie of movies) {
      const meta = metaMap.get(movie.tmdbId);
      const personalRating =
        meta?.personalRating ?? latestLogRatingByTmdbId.get(movie.tmdbId) ?? null;

      if (personalRating === null) continue;

      const tmdbRating =
        typeof movie.votes === 'number' && movie.votes > 0
          ? roundToOneDecimal(movie.votes)
          : null;

      ratedEntries.push({
        movie,
        personalRating: roundToOneDecimal(personalRating),
        tmdbRating,
      });
    }

    const ratedCount = ratedEntries.length;
    if (ratedCount === 0) {
      return {
        ratedCount: 0,
        personalAvg: null,
        tmdbAvg: null,
        delta: null,
        verdictLabel: 'Aucune note personnelle enregistrée',
        verdictTone: 'empty',
        topRatedMovies: [],
      };
    }

    const personalSum = ratedEntries.reduce((acc, item) => acc + item.personalRating, 0);
    const personalAvg = roundToOneDecimal(personalSum / ratedCount);

    const comparable = ratedEntries.filter(
      (item): item is typeof item & { tmdbRating: number } => item.tmdbRating !== null
    );

    let tmdbAvg: number | null = null;
    let delta: number | null = null;
    let verdictLabel = 'Profil noté';
    let verdictTone: ExigenceStats['verdictTone'] = 'balanced';

    if (comparable.length > 0) {
      const compPersonalAvg =
        comparable.reduce((acc, item) => acc + item.personalRating, 0) / comparable.length;
      const compTmdbAvg =
        comparable.reduce((acc, item) => acc + item.tmdbRating, 0) / comparable.length;

      tmdbAvg = roundToOneDecimal(compTmdbAvg);
      delta = roundToOneDecimal(compPersonalAvg - compTmdbAvg);

      if (delta <= -0.5) {
        verdictLabel = 'Plus sévère que la moyenne';
        verdictTone = 'strict';
      } else if (delta >= 0.5) {
        verdictLabel = 'Plus généreux que la moyenne';
        verdictTone = 'generous';
      } else {
        verdictLabel = 'Proche de la moyenne';
        verdictTone = 'balanced';
      }
    }

    const topRatedMovies: TopRatedMovieItem[] = [...ratedEntries]
      .sort(
        (a, b) =>
          b.personalRating - a.personalRating ||
          (b.tmdbRating ?? 0) - (a.tmdbRating ?? 0) ||
          a.movie.title.localeCompare(b.movie.title, 'fr')
      )
      .slice(0, 5)
      .map((item) => ({
        tmdbId: item.movie.tmdbId,
        title: item.movie.title,
        year: item.movie.release_date ? item.movie.release_date.slice(0, 4) : '',
        posterUrl: this.tmdbApi.getPosterUrl(item.movie.poster_path, 'w185'),
        personalRating: item.personalRating,
        tmdbRating: item.tmdbRating,
        delta:
          item.tmdbRating !== null
            ? roundToOneDecimal(item.personalRating - item.tmdbRating)
            : null,
      }));

    return {
      ratedCount,
      personalAvg,
      tmdbAvg,
      delta,
      verdictLabel,
      verdictTone,
      topRatedMovies,
    };
  });

  readonly missingRuntimeCount = computed(
    () => this.allMovies().filter((m) => m.runtime === undefined).length
  );

  readonly isEmptyLibrary = computed(() => this.allMovies().length < MIN_MOVIES_FOR_STATS);

  readonly vm = computed(() => ({
    period: this.period(),
    referenceYear: this.referenceYear(),
    totalMoviesInDb: this.allMovies().length,
    minMoviesRequired: MIN_MOVIES_FOR_STATS,
    isEmptyLibrary: this.isEmptyLibrary(),
    hasFilteredData: this.filteredMovies().length > 0,
    counters: this.counters(),
    decades: this.decades(),
    topGenres: this.topGenres(),
    exigence: this.exigence(),
    missingRuntimeCount: this.missingRuntimeCount(),
    canBackfill: this.tmdbConfig.isConfigured() && this.missingRuntimeCount() > 0,
    isBackfilling: this.movieService.isBackfillingMetadata(),
    isDemoActive: this.demoService.isDemoActive(),
    isDemoBusy: this.demoService.isBusy(),
  }));

  // ============ ACTIONS UTILISATEUR ============
  setPeriod(period: StatsPeriod): void {
    this.period.set(period);
  }

  navigateToMovie(tmdbId: number): void {
    this.movieService.navigateToMovie(tmdbId);
  }

  async activateDemo(): Promise<void> {
    await this.demoService.activateDemo();
  }

  async triggerBackfillIfNeeded(force = false): Promise<void> {
    if (!this.tmdbConfig.isConfigured() || this.missingRuntimeCount() === 0) {
      return;
    }
    if (!force && this.backfillTriggered) {
      return;
    }
    this.backfillTriggered = true;
    await this.movieService.backfillMissingMovieMetadata(15);
  }
}
