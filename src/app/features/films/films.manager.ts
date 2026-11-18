import { Injectable, inject, signal, computed } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import { liveQuery } from 'dexie';
import { MovieService } from '@services/movie';
import { FileSystemService } from '@services/file-system';
import { AppDb } from '@services/database-service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MediaCardItem, toMediaCardFromMovie } from '@models/media-card.model';

@Injectable()
export class FilmsManager {
  private readonly movieService = inject(MovieService);
  private readonly fileSystemService = inject(FileSystemService);
  private readonly db = inject(AppDb);
  private readonly tmdbApi = inject(TmdbApi);

  // ============ RECHERCHE (SIGNALS) ============
  readonly movieTitle = signal<string>('');
  readonly isSearchValid = computed(() => this.movieTitle().trim().length >= 3);

  // Films déjà possédés (Dexie réactif)
  readonly ownedTmdbIds = toSignal(
    from(liveQuery(() =>
      this.db.movieMetadata
        .filter(m => m.isOwned)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  readonly searchResource = rxResource({
    params: () => ({ query: this.movieTitle().trim() }),
    stream: ({ params }) => {
      if (params.query.length < 3) return from(Promise.resolve([]));
      this.movieService.searchQuery.set(params.query);
      return from(Promise.resolve(this.movieService.searchMoviesResource.value() ?? []));
    }
  });

  readonly rawResults = computed(() => this.movieService.searchMoviesResource.value() ?? []);
  readonly isSearchLoading = computed(() => this.movieService.searchMoviesResource.isLoading());

  // Données prêtes pour MediaCardComponent
  readonly cardResults = computed<MediaCardItem[]>(() => {
    const gMap = this.movieService.genresMap();
    const owned = this.ownedTmdbIds();
    return this.rawResults().map(movie => {
      const posterUrl = this.tmdbApi.getPosterUrl(movie.poster_path, 'w185');
      return toMediaCardFromMovie(
        movie,
        gMap,
        { isOwned: owned.has(movie.id) },
        posterUrl
      );
    });
  });

  // ============ VIEWMODEL UNIQUE ============
  readonly vm = computed(() => ({
    query: this.movieTitle(),
    isValid: this.isSearchValid(),
    isLoading: this.isSearchLoading(),
    data: this.cardResults(),
    totalCount: this.cardResults().length,
    isScanning: this.movieService.isScanning(),
    scanProgress: this.movieService.scanProgress(),
  }));

  // ============ ACTIONS ============
  setQuery(query: string): void {
    this.movieTitle.set(query);
  }

  clearSearch(): void {
    this.movieTitle.set('');
    this.movieService.searchQuery.set('');
  }

  async addToCollection(tmdbId: number): Promise<void> {
    await this.movieService.toggleOwned(tmdbId);
  }

  navigateToDetails(movieId: number): void {
    this.movieService.navigateToMovie(movieId);
  }

  async loadLibrary(): Promise<void> {
    try {
      const allFiles = await this.fileSystemService.openDirectoryPicker();
      if (allFiles.length === 0) return;
      await this.movieService.syncLocalLibrary(allFiles.sort());
    } catch (err) {
      console.error('Action annulée ou erreur de lecture', err);
    }
  }
}
