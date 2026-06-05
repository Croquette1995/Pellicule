import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AppDb } from '@services/database-service';
import { MovieService } from '@services/movie';
import { DatePipe } from '@angular/common';
import { MovieEntity } from '@models/entities/movie.entity';
import { GenreEntity } from '@models/entities/genre.entity';
import { GridCardComponent } from '../shared/grid-card/grid-card';
import { Paginator } from '../shared/paginator/paginator';
import { NumberUtils } from '../../utils/number.utils';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import { liveQuery } from 'dexie';
import Fuse from 'fuse.js';
import { PageEvent } from '@angular/material/paginator';
import {LibraryFiltersComponent} from './components/library-filters/library-filters';
import {TmdbApi} from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-library',
  imports: [GridCardComponent, Paginator, LibraryFiltersComponent],
  templateUrl: './library.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './library.scss',
})
export class Library {
  private router = inject(Router);
  private databaseService = inject(AppDb);
  public movieService = inject(MovieService);
  protected tmdbApi = inject(TmdbApi);

  activeTab = signal<'owned' | 'watchlist'>('owned');

  // ============ DONNÉES RÉACTIVES DEXIE ============

  ownedTmdbIds = toSignal(
    from(liveQuery(() =>
      this.databaseService.userMetadata
        .filter(meta => meta.isOwned)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );


  watchlistTmdbIds = toSignal(
    from(liveQuery(() =>
      this.databaseService.userMetadata
        .filter(meta => !meta.isWatched)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  allMovies = toSignal(
    from(liveQuery(() => this.databaseService.movies.toArray())),
    { initialValue: [] as MovieEntity[] }
  );

  allGenres = computed(() => {
    const seen = new Set<number>();
    return this.allGenresRaw().filter(g => {
      if (seen.has(g.tmdbId)) return false;
      seen.add(g.tmdbId);
      return true;
    });
  });

  allGenresRaw = toSignal(
    from(liveQuery(() => this.databaseService.genres.toArray())),
    { initialValue: [] as GenreEntity[] }
  );

  movies = computed(() => {
    const tab = this.activeTab();
    if (tab === 'owned') {
      return this.allMovies().filter(m => this.ownedTmdbIds().has(m.tmdbId));
    } else {
      return this.allMovies().filter(m => this.watchlistTmdbIds().has(m.tmdbId));
    }
  });

  // ============ FILTRES ============

  searchTerm = signal<string>('');
  selectedGenreIds = signal<number[]>([]);
  startYear = signal<number | null>(null);
  endYear = signal<number | null>(null);
  selectedDecades = signal<number[]>([]);

  minYear = computed(() => {
    const years = this.movies()
      .map(m => m.release_date ? new Date(m.release_date).getFullYear() : null)
      .filter((y): y is number => y !== null);
    return years.length > 0 ? Math.min(...years) : 1900;
  });

  maxYear = computed(() => {
    const years = this.movies()
      .map(m => m.release_date ? new Date(m.release_date).getFullYear() : null)
      .filter((y): y is number => y !== null);
    return years.length > 0 ? Math.max(...years) : new Date().getFullYear();
  });

  decadeButtons = computed(() => {
    const min = this.minYear();
    const max = this.maxYear();
    const decades = [];
    for (let d = Math.floor(min / 10) * 10; d <= Math.floor(max / 10) * 10; d += 10) {
      decades.push(d);
    }
    return decades;
  });

  genresMap = computed(() => {
    const map = new Map<number, string>();
    this.allGenres().forEach(g => map.set(g.tmdbId, g.name));
    return map;
  });

  filteredMovies = computed(() => {
    let list = this.movies();
    const term = this.searchTerm();
    const selectedIds = this.selectedGenreIds();
    const startYear = this.startYear();
    const endYear = this.endYear();
    const selectedDecades = this.selectedDecades();

    if (selectedIds.length > 0) {
      list = list.filter(m => m.genreIds?.some(id => selectedIds.includes(id)));
    }

    if (selectedDecades.length > 0) {
      list = list.filter(m => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year) return false;
        return selectedDecades.includes(Math.floor(year / 10) * 10);
      });
    }

    if (selectedDecades.length === 0 && (startYear !== null || endYear !== null)) {
      list = list.filter(m => {
        const year = m.release_date ? new Date(m.release_date).getFullYear() : null;
        if (!year) return false;
        if (startYear !== null && year < startYear) return false;
        if (endYear !== null && year > endYear) return false;
        return true;
      });
    }

    if (!term) return list;

    const fuse = new Fuse(list, { keys: ['title'], threshold: 0.3, distance: 100 });
    return fuse.search(term).map(r => r.item);
  });

  activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm()) count++;
    count += this.selectedGenreIds().length;
    count += this.selectedDecades().length;
    if (this.startYear() || this.endYear()) count++;
    return count;
  });

  // ============ PAGINATION ============

  pageSize = signal(50);
  currentPage = signal(0);

  totalPages = computed(() =>
    Math.ceil(this.filteredMovies().length / this.pageSize())
  );

  pageList = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1)
  );

  paginatedMovies = computed(() => {
    const start = this.currentPage() * this.pageSize();
    return this.filteredMovies().slice(start, start + this.pageSize());
  });

  movieCardItems = computed(() => {
    const datePipe = new DatePipe('en-US');
    const gMap = this.genresMap();
    return this.paginatedMovies().map(movie => ({
      id: movie.tmdbId,
      title: movie.title,
      subtitle: datePipe.transform(movie.release_date, 'yyyy') || '',
      imageUrl: this.tmdbApi.getPosterUrl(movie.poster_path, 'w185'),
      genres: (movie.genreIds || [])
        .map(id => gMap.get(id))
        .filter((name): name is string => !!name),
      votes: NumberUtils.roundToTwoDecimals(movie.votes),
      data: movie,
    }));
  });

  // ============ ACTIONS ============

  updateSearch(event: Event) {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.currentPage.set(0);
  }

  toggleGenre(genreId: number) {
    const current = this.selectedGenreIds();
    this.selectedGenreIds.set(
      current.includes(genreId)
        ? current.filter(id => id !== genreId)
        : [...current, genreId]
    );
    this.currentPage.set(0);
  }

  removeGenre(genreId: number) {
    this.selectedGenreIds.set(this.selectedGenreIds().filter(id => id !== genreId));
  }

  selectDecade(decade: number) {
    const current = this.selectedDecades();
    const index = current.indexOf(decade);
    this.selectedDecades.set(
      index > -1
        ? current.filter(d => d !== decade)
        : [...current, decade]
    );
    this.startYear.set(null);
    this.endYear.set(null);
    this.currentPage.set(0);
  }

  isDecadeSelected(decade: number): boolean {
    return this.selectedDecades().includes(decade);
  }

  updateStartYear(event: Event) {
    this.startYear.set(Number((event.target as HTMLInputElement).value));
    this.selectedDecades.set([]);
    this.currentPage.set(0);
  }

  updateEndYear(event: Event) {
    this.endYear.set(Number((event.target as HTMLInputElement).value));
    this.selectedDecades.set([]);
    this.currentPage.set(0);
  }

  updateStartYear2(value: number) {
    this.startYear.set(value);
    this.selectedDecades.set([]);
    this.currentPage.set(0);
  }

  updateEndYear2(value: number) {
    this.endYear.set(value);
    this.selectedDecades.set([]);
    this.currentPage.set(0);
  }

  resetFilters() {
    this.searchTerm.set('');
    this.selectedGenreIds.set([]);
    this.startYear.set(null);
    this.endYear.set(null);
    this.selectedDecades.set([]);
  }

  handlePageEvent(e: PageEvent) {
    this.pageSize.set(e.pageSize);
    this.currentPage.set(e.pageIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handlePageSelectChange(pageIndex: number) {
    this.currentPage.set(pageIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showMovieDetails(movieId: number) {
    this.router.navigate(['/films/details', movieId]);
  }
}
