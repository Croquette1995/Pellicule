import { Injectable, inject, signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import Fuse from 'fuse.js';
import { MovieRepository } from '../../repositories/movie.repository';
import { TvRepository } from '../../repositories/tv.repository';
import { MovieService } from '@services/movie';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieEntity } from '@models/entities/movie.entity';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { GenreEntity } from '@models/entities/genre.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { TvMetadata, TvWatchStatus } from '@models/entities/tv-metadata';
import {
  MediaCardItem,
  toMediaCardFromMovie,
  toMediaCardFromTv,
} from '@models/media-card.model';
import { NumberUtils } from '../../utils/number.utils';

export type SortDirection = 'asc' | 'desc' | null;
export type LibraryTab = 'owned' | 'watchlist' | 'all';
export type DisplayMode = 'table' | 'grid';
export type LibraryMediaType = 'movie' | 'tv';
export type LibraryMediaFilter = 'all' | LibraryMediaType;

export interface LibraryItemViewModel {
  id: string;
  tmdbId: number;
  mediaType: LibraryMediaType;
  title: string;
  release_date: string;
  year: string;
  votes: number | null;
  personalRating: number | null;
  posterUrl: string | null;
  genres: string[];
  genreIds: number[];
  isOwned: boolean;
  isWatched: boolean;
  tvStatus?: TvWatchStatus;
  watchedEpisodesCount?: number;
  totalEpisodesCount?: number;
  overview: string;
  mediaCard: MediaCardItem;
  raw: MovieEntity | TvShowEntity;
}

export type MovieItemViewModel = LibraryItemViewModel;

@Injectable()
export class LibraryManager {
  private readonly movieRepo = inject(MovieRepository);
  private readonly tvRepo = inject(TvRepository);
  private readonly movieService = inject(MovieService);
  private readonly tvService = inject(TvService);
  private readonly tmdbApi = inject(TmdbApi);

  // ============ ÉTAT RÉACTIF LOCAL (SIGNALS) ============
  readonly activeTab = signal<LibraryTab>('owned');
  readonly mediaTypeFilter = signal<LibraryMediaFilter>('all');
  readonly tvStatusFilter = signal<'all' | TvWatchStatus>('all');
  readonly ratedOnly = signal<boolean>(false);
  readonly searchTerm = signal<string>('');
  readonly selectedGenreIds = signal<number[]>([]);
  readonly selectedDecades = signal<number[]>([]);
  readonly startYear = signal<number | null>(null);
  readonly endYear = signal<number | null>(null);
  readonly sortColumn = signal<keyof LibraryItemViewModel | null>('title');
  readonly sortDirection = signal<SortDirection>('asc');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(50);
  readonly displayMode = signal<DisplayMode>('table');
  readonly isLoading = signal<boolean>(false);

  // ============ SOURCES DEXIE RÉACTIVES VIA REPOSITORIES ============
  readonly allMovies = toSignal(this.movieRepo.getAllMovies$(), {
    initialValue: [] as MovieEntity[],
  });

  readonly allTvShows = toSignal(this.tvRepo.getAllTvShows$(), {
    initialValue: [] as TvShowEntity[],
  });

  readonly ownedTmdbIds = toSignal(this.movieRepo.getOwnedTmdbIds$(), {
    initialValue: new Set<number>(),
  });

  readonly watchlistTmdbIds = toSignal(this.movieRepo.getWatchlistTmdbIds$(), {
    initialValue: new Set<number>(),
  });

  readonly allMetadata = toSignal(this.movieRepo.getAllMetadata$(), {
    initialValue: [] as UserMetadata[],
  });

  readonly allTvMetadata = toSignal(this.tvRepo.getAllTvMetadata$(), {
    initialValue: [] as TvMetadata[],
  });

  private readonly allGenresRaw = toSignal(this.movieRepo.getAllGenres$(), {
    initialValue: [] as GenreEntity[],
  });

  // ============ COMPUTEDS DÉRIVÉS ============
  readonly metadataMap = computed(() => {
    const map = new Map<number, UserMetadata>();
    for (const m of this.allMetadata()) {
      map.set(m.tmdbId, m);
    }
    return map;
  });

  readonly tvMetadataMap = computed(() => {
    const map = new Map<number, TvMetadata>();
    for (const m of this.allTvMetadata()) {
      map.set(m.tmdbId, m);
    }
    return map;
  });

  readonly allGenres = computed(() => {
    const seen = new Set<number>();
    return this.allGenresRaw().filter((g) => {
      if (seen.has(g.tmdbId)) return false;
      seen.add(g.tmdbId);
      return true;
    });
  });

  readonly genresMap = computed(() => {
    const map = new Map<number, string>();
    for (const g of this.allGenres()) {
      map.set(g.tmdbId, g.name);
    }
    return map;
  });

  readonly ownedTvCount = computed(
    () => this.allTvMetadata().filter((m) => m.isOwned).length
  );

  readonly watchlistTvCount = computed(
    () => this.allTvMetadata().filter((m) => m.status !== 'completed').length
  );

  readonly totalCorpusCount = computed(
    () => this.allMovies().length + this.allTvShows().length
  );

  // Construction unifiée Films + Séries filtrée par onglet de collection
  readonly tabItems = computed<LibraryItemViewModel[]>(() => {
    const tab = this.activeTab();
    const gMap = this.genresMap();
    const movieMetaMap = this.metadataMap();
    const tvMetaMap = this.tvMetadataMap();
    const ownedMovies = this.ownedTmdbIds();
    const watchlistMovies = this.watchlistTmdbIds();

    const movieItems: LibraryItemViewModel[] = this.allMovies()
      .filter((m) => {
        if (tab === 'owned') return ownedMovies.has(m.tmdbId);
        if (tab === 'watchlist') return watchlistMovies.has(m.tmdbId);
        return true;
      })
      .map((movie) => {
        const meta = movieMetaMap.get(movie.tmdbId);
        const posterUrl = this.tmdbApi.getPosterUrl(movie.poster_path, 'w185');
        const year = movie.release_date ? movie.release_date.slice(0, 4) : '';
        const genreNames = (movie.genreIds || [])
          .map((id) => gMap.get(id))
          .filter((name): name is string => !!name);
        const isOwned = meta?.isOwned ?? false;
        const isWatched = meta?.isWatched ?? false;
        const personalRating = meta?.personalRating ?? null;

        return {
          id: `movie-${movie.tmdbId}`,
          tmdbId: movie.tmdbId,
          mediaType: 'movie',
          title: movie.title,
          release_date: movie.release_date,
          year,
          votes: NumberUtils.roundToTwoDecimals(movie.votes),
          personalRating,
          posterUrl,
          genres: genreNames,
          genreIds: movie.genreIds ?? [],
          isOwned,
          isWatched,
          overview: movie.overview ?? '',
          mediaCard: toMediaCardFromMovie(
            movie,
            gMap,
            { isOwned, isWatched, personalRating },
            posterUrl
          ),
          raw: movie,
        };
      });

    const tvItems: LibraryItemViewModel[] = this.allTvShows()
      .filter((show) => {
        const meta = tvMetaMap.get(show.tmdbId);
        if (!meta) return tab === 'all';
        if (tab === 'owned') return meta.isOwned;
        if (tab === 'watchlist') return meta.status !== 'completed';
        return true;
      })
      .map((show) => {
        const meta = tvMetaMap.get(show.tmdbId);
        const posterUrl = this.tmdbApi.getPosterUrl(show.poster_path, 'w185');
        const year = show.first_air_date ? show.first_air_date.slice(0, 4) : '';
        const genreNames = (show.genreIds || [])
          .map((id) => gMap.get(id))
          .filter((name): name is string => !!name);
        const isOwned = meta?.isOwned ?? false;
        const isWatched = meta?.status === 'completed';
        const personalRating = meta?.personalRating ?? null;

        return {
          id: `tv-${show.tmdbId}`,
          tmdbId: show.tmdbId,
          mediaType: 'tv',
          title: show.name,
          release_date: show.first_air_date,
          year,
          votes: NumberUtils.roundToTwoDecimals(show.votes),
          personalRating,
          posterUrl,
          genres: genreNames,
          genreIds: show.genreIds ?? [],
          isOwned,
          isWatched,
          tvStatus: meta?.status ?? 'to_watch',
          watchedEpisodesCount: meta?.watchedEpisodes?.length ?? 0,
          totalEpisodesCount: show.numberOfEpisodes,
          overview: show.overview ?? '',
          mediaCard: toMediaCardFromTv(show, gMap, posterUrl, {
            isOwned,
            isWatched,
            personalRating,
          }),
          raw: show,
        };
      });

    return [...movieItems, ...tvItems];
  });

  readonly minYear = computed(() => {
    const years = this.tabItems()
      .map((m) => (m.release_date ? new Date(m.release_date).getFullYear() : null))
      .filter((y): y is number => y !== null && !isNaN(y));
    return years.length > 0 ? Math.min(...years) : 1900;
  });

  readonly maxYear = computed(() => {
    const years = this.tabItems()
      .map((m) => (m.release_date ? new Date(m.release_date).getFullYear() : null))
      .filter((y): y is number => y !== null && !isNaN(y));
    return years.length > 0 ? Math.max(...years) : new Date().getFullYear();
  });

  readonly decadeButtons = computed(() => {
    const min = this.minYear();
    const max = this.maxYear();
    const decades: number[] = [];
    for (let d = Math.floor(min / 10) * 10; d <= Math.floor(max / 10) * 10; d += 10) {
      decades.push(d);
    }
    return decades;
  });

  // Filtrage combiné : type (Tous/Films/Séries), statut TV, recherche Fuse.js, genres, décennies, années
  readonly filteredItems = computed(() => {
    let list = this.tabItems();
    const mediaFilter = this.mediaTypeFilter();
    const statusFilter = this.tvStatusFilter();
    const onlyRated = this.ratedOnly();
    const term = this.searchTerm().trim();
    const selectedIds = this.selectedGenreIds();
    const startY = this.startYear();
    const endY = this.endYear();
    const selectedDecades = this.selectedDecades();

    if (mediaFilter !== 'all') {
      list = list.filter((item) => item.mediaType === mediaFilter);
    }

    if (mediaFilter !== 'movie' && statusFilter !== 'all') {
      list = list.filter(
        (item) => item.mediaType === 'tv' && item.tvStatus === statusFilter
      );
    }

    if (onlyRated) {
      list = list.filter((item) => item.personalRating !== null);
    }

    if (selectedIds.length > 0) {
      list = list.filter((m) => m.genreIds.some((id) => selectedIds.includes(id)));
    }

    if (selectedDecades.length > 0) {
      list = list.filter((m) => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year || isNaN(year)) return false;
        return selectedDecades.includes(Math.floor(year / 10) * 10);
      });
    } else if (startY !== null || endY !== null) {
      list = list.filter((m) => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year || isNaN(year)) return false;
        if (startY !== null && year < startY) return false;
        if (endY !== null && year > endY) return false;
        return true;
      });
    }

    if (!term) return list;

    const fuse = new Fuse(list, { keys: ['title'], threshold: 0.3, distance: 100 });
    return fuse.search(term).map((r) => r.item);
  });

  // Tri local calculé
  readonly sortedItems = computed(() => {
    const list = [...this.filteredItems()];
    const col = this.sortColumn();
    const dir = this.sortDirection();

    if (!col || !dir) return list;

    return list.sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';

      if (col === 'title') {
        valA = a.title ?? '';
        valB = b.title ?? '';
      } else if (col === 'release_date' || col === 'year') {
        valA = a.release_date ?? '';
        valB = b.release_date ?? '';
      } else if (col === 'votes') {
        valA = a.votes ?? 0;
        valB = b.votes ?? 0;
        return dir === 'asc' ? valA - valB : valB - valA;
      } else if (col === 'personalRating') {
        if (a.personalRating === null && b.personalRating === null) return 0;
        if (a.personalRating === null) return 1;
        if (b.personalRating === null) return -1;
        return dir === 'asc'
          ? a.personalRating - b.personalRating
          : b.personalRating - a.personalRating;
      }

      const cmp = valA.toString().localeCompare(valB.toString(), undefined, { numeric: true });
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.sortedItems().length / this.pageSize()))
  );

  readonly pageList = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1)
  );

  readonly viewData = computed<LibraryItemViewModel[]>(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedItems().slice(start, start + this.pageSize());
  });

  readonly activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm()) count++;
    if (this.mediaTypeFilter() !== 'all') count++;
    if (this.tvStatusFilter() !== 'all') count++;
    if (this.ratedOnly()) count++;
    count += this.selectedGenreIds().length;
    count += this.selectedDecades().length;
    if (this.startYear() || this.endYear()) count++;
    return count;
  });

  // ============ VIEWMODEL UNIQUE ============
  readonly vm = computed(() => ({
    data: this.viewData(),
    totalCount: this.filteredItems().length,
    isLoading: this.isLoading(),
    sortColumn: this.sortColumn(),
    sortDirection: this.sortDirection(),
    pageIndex: this.pageIndex(),
    pageSize: this.pageSize(),
    totalPages: this.totalPages(),
    pageList: this.pageList(),
    activeTab: this.activeTab(),
    mediaTypeFilter: this.mediaTypeFilter(),
    tvStatusFilter: this.tvStatusFilter(),
    ratedOnly: this.ratedOnly(),
    activeFiltersCount: this.activeFiltersCount(),
    displayMode: this.displayMode(),
    ownedCount: this.ownedTmdbIds().size + this.ownedTvCount(),
    watchlistCount: this.watchlistTmdbIds().size + this.watchlistTvCount(),
    totalMoviesCount: this.totalCorpusCount(),
  }));

  // ============ ACTIONS UTILISATEUR ============
  setTab(tab: LibraryTab): void {
    this.activeTab.set(tab);
    this.pageIndex.set(0);
  }

  setMediaTypeFilter(type: LibraryMediaFilter): void {
    this.mediaTypeFilter.set(type);
    if (type === 'movie') {
      this.tvStatusFilter.set('all');
    }
    this.pageIndex.set(0);
  }

  setTvStatusFilter(status: 'all' | TvWatchStatus): void {
    this.tvStatusFilter.set(status);
    this.pageIndex.set(0);
  }

  toggleRatedOnly(): void {
    this.ratedOnly.update((v) => !v);
    this.pageIndex.set(0);
  }

  setSearch(term: string): void {
    this.searchTerm.set(term);
    this.pageIndex.set(0);
  }

  toggleGenre(genreId: number): void {
    const current = this.selectedGenreIds();
    this.selectedGenreIds.set(
      current.includes(genreId)
        ? current.filter((id) => id !== genreId)
        : [...current, genreId]
    );
    this.pageIndex.set(0);
  }

  removeGenre(genreId: number): void {
    this.selectedGenreIds.set(this.selectedGenreIds().filter((id) => id !== genreId));
    this.pageIndex.set(0);
  }

  selectDecade(decade: number): void {
    const current = this.selectedDecades();
    const index = current.indexOf(decade);
    this.selectedDecades.set(
      index > -1 ? current.filter((d) => d !== decade) : [...current, decade]
    );
    this.startYear.set(null);
    this.endYear.set(null);
    this.pageIndex.set(0);
  }

  setStartYear(year: number | null): void {
    this.startYear.set(year);
    this.selectedDecades.set([]);
    this.pageIndex.set(0);
  }

  setEndYear(year: number | null): void {
    this.endYear.set(year);
    this.selectedDecades.set([]);
    this.pageIndex.set(0);
  }

  clearYears(): void {
    this.startYear.set(null);
    this.endYear.set(null);
    this.pageIndex.set(0);
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.mediaTypeFilter.set('all');
    this.tvStatusFilter.set('all');
    this.ratedOnly.set(false);
    this.selectedGenreIds.set([]);
    this.selectedDecades.set([]);
    this.startYear.set(null);
    this.endYear.set(null);
    this.pageIndex.set(0);
  }

  toggleSort(column: keyof LibraryItemViewModel): void {
    if (this.sortColumn() !== column) {
      this.sortColumn.set(column);
      this.sortDirection.set('asc');
    } else if (this.sortDirection() === 'asc') {
      this.sortDirection.set('desc');
    } else {
      this.sortColumn.set(null);
      this.sortDirection.set(null);
    }
  }

  setPage(pageIndex: number): void {
    this.pageIndex.set(pageIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setPageSize(pageSize: number): void {
    this.pageSize.set(pageSize);
    this.pageIndex.set(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setDisplayMode(mode: DisplayMode): void {
    this.displayMode.set(mode);
  }

  async toggleOwned(tmdbId: number, mediaType: LibraryMediaType = 'movie'): Promise<void> {
    if (mediaType === 'tv') {
      await this.tvService.toggleOwned(tmdbId);
    } else {
      await this.movieService.toggleOwned(tmdbId);
    }
  }

  async toggleWatched(tmdbId: number, mediaType: LibraryMediaType = 'movie'): Promise<void> {
    if (mediaType === 'tv') {
      const current = this.tvMetadataMap().get(tmdbId)?.status ?? 'to_watch';
      const next: TvWatchStatus =
        current === 'to_watch'
          ? 'watching'
          : current === 'watching'
            ? 'completed'
            : 'to_watch';
      await this.tvService.setStatus(tmdbId, next);
    } else {
      await this.movieService.toggleWatched(tmdbId);
    }
  }

  navigateToDetails(tmdbId: number, mediaType: LibraryMediaType = 'movie'): void {
    if (mediaType === 'tv') {
      this.tvService.navigateToTv(tmdbId);
    } else {
      this.movieService.navigateToMovie(tmdbId);
    }
  }

  tvStatusLabel(status?: TvWatchStatus): string {
    switch (status) {
      case 'watching':
        return 'EN COURS';
      case 'completed':
        return 'TERMINÉE';
      default:
        return 'À VOIR';
    }
  }
}
