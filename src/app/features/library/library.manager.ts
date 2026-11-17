import { Injectable, inject, signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import { liveQuery } from 'dexie';
import Fuse from 'fuse.js';
import { AppDb } from '@services/database-service';
import { MovieRepository } from '../../repositories/movie.repository';
import { MovieService } from '@services/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieEntity } from '@models/entities/movie.entity';
import { GenreEntity } from '@models/entities/genre.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { MediaCardItem, toMediaCardFromMovie } from '@models/media-card.model';
import { NumberUtils } from '../../utils/number.utils';

export type SortDirection = 'asc' | 'desc' | null;
export type LibraryTab = 'owned' | 'watchlist';
export type DisplayMode = 'table' | 'grid';

export interface MovieItemViewModel {
  id: number;
  tmdbId: number;
  title: string;
  release_date: string;
  year: string;
  votes: number | null;
  posterUrl: string | null;
  genres: string[];
  isOwned: boolean;
  isWatched: boolean;
  overview: string;
  mediaCard: MediaCardItem;
  raw: MovieEntity;
}

@Injectable()
export class LibraryManager {
  private readonly db = inject(AppDb);
  private readonly repo = inject(MovieRepository);
  private readonly movieService = inject(MovieService);
  private readonly tmdbApi = inject(TmdbApi);

  // ============ ÉTAT RÉACTIF LOCAL (SIGNALS) ============
  readonly activeTab = signal<LibraryTab>('owned');
  readonly searchTerm = signal<string>('');
  readonly selectedGenreIds = signal<number[]>([]);
  readonly selectedDecades = signal<number[]>([]);
  readonly startYear = signal<number | null>(null);
  readonly endYear = signal<number | null>(null);
  readonly sortColumn = signal<keyof MovieItemViewModel | null>('title');
  readonly sortDirection = signal<SortDirection>('asc');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(50);
  readonly displayMode = signal<DisplayMode>('table');
  readonly isLoading = signal<boolean>(false);

  // ============ SOURCES DEXIE RÉACTIVES ============
  readonly allMovies = toSignal(
    from(liveQuery(() => this.db.movies.toArray())),
    { initialValue: [] as MovieEntity[] }
  );

  readonly ownedTmdbIds = toSignal(
    from(liveQuery(() =>
      this.db.userMetadata
        .filter(meta => meta.isOwned)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  readonly watchlistTmdbIds = toSignal(
    from(liveQuery(() =>
      this.db.userMetadata
        .filter(meta => !meta.isWatched)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  readonly allMetadata = toSignal(
    from(liveQuery(() => this.db.userMetadata.toArray())),
    { initialValue: [] as UserMetadata[] }
  );

  private readonly allGenresRaw = toSignal(
    from(liveQuery(() => this.db.genres.toArray())),
    { initialValue: [] as GenreEntity[] }
  );

  // ============ COMPUTEDS DÉRIVÉS ============
  readonly metadataMap = computed(() => {
    const map = new Map<number, UserMetadata>();
    for (const m of this.allMetadata()) {
      map.set(m.tmdbId, m);
    }
    return map;
  });

  readonly allGenres = computed(() => {
    const seen = new Set<number>();
    return this.allGenresRaw().filter(g => {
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

  // Films du tab courant (owned ou watchlist)
  readonly tabMovies = computed(() => {
    const tab = this.activeTab();
    const owned = this.ownedTmdbIds();
    const watchlist = this.watchlistTmdbIds();
    return this.allMovies().filter(m =>
      tab === 'owned' ? owned.has(m.tmdbId) : watchlist.has(m.tmdbId)
    );
  });

  readonly minYear = computed(() => {
    const years = this.tabMovies()
      .map(m => m.release_date ? new Date(m.release_date).getFullYear() : null)
      .filter((y): y is number => y !== null && !isNaN(y));
    return years.length > 0 ? Math.min(...years) : 1900;
  });

  readonly maxYear = computed(() => {
    const years = this.tabMovies()
      .map(m => m.release_date ? new Date(m.release_date).getFullYear() : null)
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

  // Filtrage combiné : recherche Fuse.js, genres, décennies, années
  readonly filteredMovies = computed(() => {
    let list = this.tabMovies();
    const term = this.searchTerm().trim();
    const selectedIds = this.selectedGenreIds();
    const startY = this.startYear();
    const endY = this.endYear();
    const selectedDecades = this.selectedDecades();

    if (selectedIds.length > 0) {
      list = list.filter(m => m.genreIds?.some(id => selectedIds.includes(id)));
    }

    if (selectedDecades.length > 0) {
      list = list.filter(m => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year || isNaN(year)) return false;
        return selectedDecades.includes(Math.floor(year / 10) * 10);
      });
    } else if (startY !== null || endY !== null) {
      list = list.filter(m => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year || isNaN(year)) return false;
        if (startY !== null && year < startY) return false;
        if (endY !== null && year > endY) return false;
        return true;
      });
    }

    if (!term) return list;

    const fuse = new Fuse(list, { keys: ['title'], threshold: 0.3, distance: 100 });
    return fuse.search(term).map(r => r.item);
  });

  // Tri local calculé
  readonly sortedMovies = computed(() => {
    const list = [...this.filteredMovies()];
    const col = this.sortColumn();
    const dir = this.sortDirection();

    if (!col || !dir) return list;

    return list.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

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
      }

      const cmp = valA.toString().localeCompare(valB.toString(), undefined, { numeric: true });
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.sortedMovies().length / this.pageSize()))
  );

  readonly pageList = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1)
  );

  readonly paginatedMovies = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedMovies().slice(start, start + this.pageSize());
  });

  readonly activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm()) count++;
    count += this.selectedGenreIds().length;
    count += this.selectedDecades().length;
    if (this.startYear() || this.endYear()) count++;
    return count;
  });

  // Transformation en MovieItemViewModel avec MediaCardItem précalculé
  readonly viewData = computed<MovieItemViewModel[]>(() => {
    const gMap = this.genresMap();
    const metaMap = this.metadataMap();

    return this.paginatedMovies().map(movie => {
      const meta = metaMap.get(movie.tmdbId);
      const posterUrl = this.tmdbApi.getPosterUrl(movie.poster_path, 'w185');
      const year = movie.release_date ? movie.release_date.slice(0, 4) : '';
      const genreNames = (movie.genreIds || [])
        .map(id => gMap.get(id))
        .filter((name): name is string => !!name);

      const mediaCard = toMediaCardFromMovie(
        movie,
        gMap,
        { isOwned: meta?.isOwned ?? false, isWatched: meta?.isWatched ?? false },
        posterUrl
      );

      return {
        id: movie.tmdbId,
        tmdbId: movie.tmdbId,
        title: movie.title,
        release_date: movie.release_date,
        year,
        votes: NumberUtils.roundToTwoDecimals(movie.votes),
        posterUrl,
        genres: genreNames,
        isOwned: meta?.isOwned ?? false,
        isWatched: meta?.isWatched ?? false,
        overview: movie.overview ?? '',
        mediaCard,
        raw: movie,
      };
    });
  });

  // ============ VIEWMODEL UNIQUE ============
  readonly vm = computed(() => ({
    data: this.viewData(),
    totalCount: this.filteredMovies().length,
    isLoading: this.isLoading(),
    sortColumn: this.sortColumn(),
    sortDirection: this.sortDirection(),
    pageIndex: this.pageIndex(),
    pageSize: this.pageSize(),
    totalPages: this.totalPages(),
    pageList: this.pageList(),
    activeTab: this.activeTab(),
    activeFiltersCount: this.activeFiltersCount(),
    displayMode: this.displayMode(),
    ownedCount: this.ownedTmdbIds().size,
    watchlistCount: this.watchlistTmdbIds().size,
    totalMoviesCount: this.allMovies().length,
  }));

  // ============ ACTIONS UTILISATEUR ============
  setTab(tab: LibraryTab): void {
    this.activeTab.set(tab);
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
        ? current.filter(id => id !== genreId)
        : [...current, genreId]
    );
    this.pageIndex.set(0);
  }

  removeGenre(genreId: number): void {
    this.selectedGenreIds.set(this.selectedGenreIds().filter(id => id !== genreId));
    this.pageIndex.set(0);
  }

  selectDecade(decade: number): void {
    const current = this.selectedDecades();
    const index = current.indexOf(decade);
    this.selectedDecades.set(
      index > -1 ? current.filter(d => d !== decade) : [...current, decade]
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
    this.selectedGenreIds.set([]);
    this.selectedDecades.set([]);
    this.startYear.set(null);
    this.endYear.set(null);
    this.pageIndex.set(0);
  }

  toggleSort(column: keyof MovieItemViewModel): void {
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

  async toggleOwned(tmdbId: number): Promise<void> {
    await this.movieService.toggleOwned(tmdbId);
  }

  async toggleWatched(tmdbId: number): Promise<void> {
    await this.movieService.toggleWatched(tmdbId);
  }

  navigateToDetails(tmdbId: number): void {
    this.movieService.navigateToMovie(tmdbId);
  }
}
