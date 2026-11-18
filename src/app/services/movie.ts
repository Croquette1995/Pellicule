import {Injectable, inject, signal, computed} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, map, of, forkJoin, switchMap } from 'rxjs';
import { Router } from '@angular/router';
import {MovieRepository} from '../repositories/movie.repository';
import {WatchLogRepository} from '../repositories/watch-log.repository';
import {TmdbApi} from '@services/api/tmdb-api.service';
import {TmdbConfigService} from '@services/api/tmdb-config.service';
import {MovieDetails} from '@models/movie';
import {MovieEntity} from '@models/entities/movie.entity';
import {PersonDetails} from '@models/person';
import {UserMetadata} from '@models/entities/user-metadata';
import {WatchLogEntity} from '@models/entities/watch-log.entity';
import {ToastService} from '@services/toast.service';
import {parseMediaFilename} from '../utils/filename-parser.util';

@Injectable({ providedIn: 'root' })
export class MovieService {

  private api = inject(TmdbApi);
  private tmdbConfig = inject(TmdbConfigService);
  private repo = inject(MovieRepository);
  private watchLogRepo = inject(WatchLogRepository);
  private router = inject(Router);
  private toast = inject(ToastService);

  // ============ SIGNALS D'ÉTAT ============

  currentMovieId = signal<number | null>(null);
  currentPage = signal<number>(1);
  searchQuery = signal<string>('');
  scanProgress = signal({ current: 0, total: 0, percentage: 0 });
  isScanning = signal(false);
  isBackfillingMetadata = signal(false);
  failedMovies = signal<{ fileName: string; title: string; year: string | null }[]>([]);

  // ============ RESOURCES GLOBALES ============

  popularMoviesResource = rxResource({
    params: () => ({ page: this.currentPage() }),
    stream: ({ params }) =>
      this.api.getMoviePopular(params.page).pipe(map(r => r.results))
  });

  nowPlayingResource = rxResource({
    params: () => ({}),
    stream: () => this.api.getMovieNowPlaying('BE').pipe(map(r => r.results))
  });

  searchMoviesResource = rxResource({
    params: () => ({ query: this.searchQuery() }),
    stream: ({ params }) => {
      if (!params.query.trim()) return of([]);
      return this.api.searchMovies(params.query).pipe(map(r => r.results));
    }
  });

  genresResource = rxResource({
    params: () => ({}),
    stream: () => this.api.getGenres()
  });

  genresMap = computed(() => {
    const map = new Map<number, string>();
    const data = this.genresResource.value();
    if (data?.genres) {
      data.genres.forEach(g => map.set(g.id, g.name));
    }
    return map;
  });

  trendingPeopleResource = rxResource({
    params: () => ({}),
    stream: () =>
      this.api.getMovieNowPlaying('BE').pipe(
        switchMap(res => {
          const topMovies = res.results.slice(0, 10);
          return forkJoin(
            topMovies.map(movie =>
              this.api.getMovieCredits(movie.id).pipe(
                map(credits => [
                  ...credits.cast.slice(0, 3),
                  ...credits.crew.filter(m => m.job === 'Director')
                ])
              )
            )
          );
        }),
        map(allPeople => {
          const flattened = allPeople.flat();
          const unique = [...new Map(flattened.map(p => [p.id, p])).values()];
          return unique.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
        })
      )
  });

  // ============ RESOURCES DU FILM COURANT ============

  movieDetailsResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getMovieDetails(params.id);
    }
  });

  movieCreditsResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getMovieCredits(params.id);
    }
  });

  movieVideosResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getMovieVideos(params.id).pipe(
        map(res => res.results.filter(v => v.site === 'YouTube' && v.type === 'Trailer'))
      );
    }
  });

  movieRecommendationsResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getMovieRecommendations(params.id).pipe(map(r => r.results));
    }
  });

  watchProvidersResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getMovieWatchProviders(params.id).pipe(
        map(res => res.results['BE'] || null)
      );
    }
  });

  movieMetadataResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.repo.getMetadataByTmdbId$(params.id);
    }
  });

  movieWatchLogsResource = rxResource({
    params: () => ({ id: this.currentMovieId() }),
    stream: ({ params }) => {
      if (!params.id) return of([] as WatchLogEntity[]);
      return this.watchLogRepo.getLogsByTmdbId$(params.id);
    }
  });

  // ============ LOGIQUE MÉTIER ============

  async getPersonDetails(personId: number): Promise<PersonDetails> {
    return firstValueFrom(this.api.getPersonDetails(personId));
  }

  async toggleOwned(tmdbId: number): Promise<void> {
    await this.ensureMovieExists(tmdbId);
    const meta = await this.repo.getMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateMetadata(tmdbId, { isOwned: !meta.isOwned });
    } else {
      await this.repo.upsertMetadata({
        tmdbId, isOwned: true, isWatched: false,
        personalRating: null, addedAt: new Date()
      });
    }
  }

  async toggleWatched(tmdbId: number): Promise<void> {
    await this.ensureMovieExists(tmdbId);
    const meta = await this.repo.getMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateMetadata(tmdbId, { isWatched: !meta.isWatched });
    } else {
      await this.repo.upsertMetadata({
        tmdbId, isOwned: false, isWatched: true,
        personalRating: null, addedAt: new Date()
      });
    }
  }

  async setPersonalRating(tmdbId: number, rating: number | null): Promise<void> {
    await this.ensureMovieExists(tmdbId);
    const meta = await this.repo.getMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateMetadata(tmdbId, { personalRating: rating });
    } else {
      await this.repo.upsertMetadata({
        tmdbId,
        isOwned: false,
        isWatched: false,
        personalRating: rating,
        addedAt: new Date(),
      });
    }
    if (rating !== null) {
      this.toast.show('Note enregistrée', `${rating} / 10`, 'ÉVALUATION');
    } else {
      this.toast.show('Note effacée', 'La note personnelle a été retirée.', 'ÉVALUATION');
    }
  }

  async addWatchLog(
    payload: Omit<WatchLogEntity, 'id' | 'createdAt'>
  ): Promise<WatchLogEntity> {
    await this.ensureMovieExists(payload.tmdbId);
    const created = await this.watchLogRepo.addLog(payload);
    const meta = await this.repo.getMetadataByTmdbId(payload.tmdbId);

    if (meta) {
      const updates: Partial<UserMetadata> = { isWatched: true };
      if (payload.rating !== null) {
        updates.personalRating = payload.rating;
      }
      await this.repo.updateMetadata(payload.tmdbId, updates);
    } else {
      await this.repo.upsertMetadata({
        tmdbId: payload.tmdbId,
        isOwned: false,
        isWatched: true,
        personalRating: payload.rating ?? null,
        addedAt: new Date(),
      });
    }

    this.toast.show(
      'Projection consignée',
      'Le visionnage a été archivé dans votre journal.',
      'JOURNAL'
    );
    return created;
  }

  async updateWatchLog(
    id: string,
    changes: Partial<Omit<WatchLogEntity, 'id'>>
  ): Promise<void> {
    const existing = await this.watchLogRepo.getLogById(id);
    await this.watchLogRepo.updateLog(id, changes);

    if (existing && changes.rating !== undefined && changes.rating !== null) {
      const logs = await this.watchLogRepo.getLogsByTmdbId(existing.tmdbId);
      if (logs[0]?.id === id) {
        const meta = await this.repo.getMetadataByTmdbId(existing.tmdbId);
        if (meta) {
          await this.repo.updateMetadata(existing.tmdbId, {
            personalRating: changes.rating,
          });
        }
      }
    }

    this.toast.show(
      'Entrée mise à jour',
      'La fiche de visionnage a été actualisée.',
      'JOURNAL'
    );
  }

  async deleteWatchLog(id: string): Promise<void> {
    const existing = await this.watchLogRepo.getLogById(id);
    if (!existing) return;

    await this.watchLogRepo.deleteLog(id);
    const remaining = await this.watchLogRepo.getLogsByTmdbId(existing.tmdbId);

    if (remaining.length === 0) {
      const meta = await this.repo.getMetadataByTmdbId(existing.tmdbId);
      if (meta?.isWatched) {
        await this.repo.updateMetadata(existing.tmdbId, { isWatched: false });
      }
    }

    this.toast.show(
      'Entrée supprimée',
      'Le visionnage a été retiré du journal.',
      'JOURNAL'
    );
  }

  private async ensureMovieExists(tmdbId: number): Promise<void> {
    const existing = await this.repo.getMovieByTmdbId(tmdbId);
    if (existing) return;
    const details = await firstValueFrom(this.api.getMovieDetails(tmdbId));
    await this.repo.upsertMovie(this.mapDetailsToEntity(details));
  }

  async syncLocalLibrary(fileList: string[]): Promise<void> {
    if (this.isScanning()) return;
    this.isScanning.set(true);
    this.failedMovies.set([]);

    // Genres
    try {
      const genreRes = await firstValueFrom(this.api.getGenres());
      await this.repo.upsertGenres(genreRes.genres);
    } catch (e) {
      console.error('Erreur genres:', e);
    }

    // Films
    for (let i = 0; i < fileList.length; i++) {
      const fileName = fileList[i];
      const { title, year } = parseMediaFilename(fileName);

      try {
        const searchRes = await firstValueFrom(
          this.api.searchMovieByTitleAndYear(title, year ?? undefined)
        );
        const movie = searchRes.results[0] ?? null;

        if (movie) {
          const details = await firstValueFrom(this.api.getMovieDetails(movie.id));
          await this.repo.upsertMovie(this.mapDetailsToEntity(details));
          await this.repo.upsertMetadata({
            tmdbId: movie.id,
            isOwned: true,
            isWatched: false,
            personalRating: null,
            addedAt: new Date(),
            filePath: fileName
          });
          this.scanProgress.set({
            current: i + 1,
            total: fileList.length,
            percentage: Math.round(((i + 1) / fileList.length) * 100)
          });
          await this.delay(200);
        } else {
          const suggestions = await firstValueFrom(this.api.searchMovies(title));
          await this.repo.addUnresolved({
            filename: fileName, title, year,
            suggestions: suggestions.results.slice(0, 5)
          });
          this.failedMovies.update(f => [...f, { fileName, title, year }]);
        }
      } catch (e) {
        console.error(`Erreur fichier ${fileName}:`, e);
        this.failedMovies.update(f => [...f, { fileName, title, year }]);
      }
    }

    this.isScanning.set(false);
    this.scanProgress.set({ current: 0, total: 0, percentage: 0 });
  }

  async resolveUnresolvedMovie(unresolved: any, selectedMovie: any): Promise<void> {
    const details = await firstValueFrom(this.api.getMovieDetails(selectedMovie.id));
    await this.repo.upsertMovie(this.mapDetailsToEntity(details));
    await this.repo.upsertMetadata({
      tmdbId: selectedMovie.id,
      isOwned: true,
      isWatched: false,
      personalRating: null,
      addedAt: new Date(),
      filePath: unresolved.filename
    });
    await this.repo.deleteUnresolved(unresolved.id);
  }

  async wipeAll(): Promise<void> {
    await this.repo.wipeAll();
  }

  /**
   * Complète progressivement les métadonnées légères (`runtime`, `originalLanguage`)
   * des films déjà enregistrés en base qui en sont dépourvus.
   */
  async backfillMissingMovieMetadata(limit = 15): Promise<number> {
    if (this.isBackfillingMetadata() || !this.tmdbConfig.isConfigured()) {
      return 0;
    }

    this.isBackfillingMetadata.set(true);
    let updatedCount = 0;

    try {
      const movies = await this.repo.getAllMovies();
      const missing = movies
        .filter((movie) => movie.runtime === undefined || movie.originalLanguage === undefined)
        .slice(0, limit);

      for (const movie of missing) {
        try {
          const details = await firstValueFrom(this.api.getMovieDetails(movie.tmdbId));
          const changes: Partial<Omit<MovieEntity, 'id' | 'tmdbId'>> = {};

          if (
            movie.runtime === undefined &&
            typeof details.runtime === 'number' &&
            details.runtime > 0
          ) {
            changes.runtime = details.runtime;
          }
          if (movie.originalLanguage === undefined && details.original_language) {
            changes.originalLanguage = details.original_language;
          }

          if (Object.keys(changes).length > 0) {
            await this.repo.updateMovie(movie.tmdbId, changes);
            updatedCount++;
          }
        } catch {
          // On ignore les échecs unitaires (hors-ligne, quota TMDB) pour ne pas bloquer le lot
        }
      }
    } finally {
      this.isBackfillingMetadata.set(false);
    }

    return updatedCount;
  }

  // ============ NAVIGATION ============

  navigateToMovie(movieId: number): void {
    this.router.navigate(['/films/details', movieId]);
  }

  // ============ HELPERS PRIVÉS ============

  private mapDetailsToEntity(details: MovieDetails): Omit<MovieEntity, 'id'> {
    return {
      tmdbId: details.id,
      title: details.title,
      poster_path: details.poster_path,
      release_date: details.release_date,
      overview: details.overview,
      votes: details.vote_average,
      genreIds: details.genres.map(g => g.id),
      ...(typeof details.runtime === 'number' && details.runtime > 0
        ? { runtime: details.runtime }
        : {}),
      ...(details.original_language ? { originalLanguage: details.original_language } : {}),
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }


  allMetadataResource = rxResource({
    params: () => ({}),
    stream: () => this.repo.getAllMetadata$()
  });

  allMetadataMap = computed(() => {
    const map = new Map<number, UserMetadata>();
    (this.allMetadataResource.value() ?? []).forEach(m => map.set(m.tmdbId, m));
    return map;
  });
}
