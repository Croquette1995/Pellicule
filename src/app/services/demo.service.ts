import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import {
  DEMO_GENRES,
  DEMO_MOVIES,
  DEMO_SCAN_FILENAMES,
  DEMO_TV_SHOWS,
  DEMO_UNRESOLVED_MOVIES,
  DemoMovieSeed,
  DemoTvSeed,
} from '../data/demo-seed.data';
import { MovieRepository } from '../repositories/movie.repository';
import { TvRepository } from '../repositories/tv.repository';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TmdbConfigService } from '@services/api/tmdb-config.service';
import { AuthService } from '@services/authService';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { MovieEntity } from '@models/entities/movie.entity';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { UnresolvedMovieEntity } from '@models/entities/unresolved-movie.entity';

const TMDB_ENRICH_TIMEOUT_MS = 4000;

@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly auth = inject(AuthService);
  private readonly movieRepo = inject(MovieRepository);
  private readonly tvRepo = inject(TvRepository);
  private readonly movieService = inject(MovieService);
  private readonly tmdbApi = inject(TmdbApi);
  private readonly tmdbConfig = inject(TmdbConfigService);
  private readonly toast = inject(ToastService);

  readonly isDemoActive = this.auth.isDemoUser;
  readonly isBusy = signal(false);

  async activateDemo(): Promise<void> {
    if (this.isBusy()) {
      return;
    }

    this.isBusy.set(true);
    try {
      const connected = await this.auth.loginAsDemo();
      if (!connected) {
        return;
      }

      const isEmpty = await this.movieRepo.isDatabaseEmpty();
      if (isEmpty) {
        await this.seedDemoData();
        await this.auth.syncDemoState('push');
      }

      this.toast.show(
        'Édition Démo activée',
        'Bibliothèque de démonstration connectée et synchronisée via Dexie Cloud.',
        'ÉDITION DÉMO',
        'success'
      );
    } finally {
      this.isBusy.set(false);
    }
  }

  async resetDemo(): Promise<void> {
    if (this.isBusy()) {
      return;
    }

    this.isBusy.set(true);
    try {
      const connected = this.isDemoActive() ? true : await this.auth.loginAsDemo();
      if (!connected) {
        return;
      }

      await this.movieRepo.wipeAll();
      await this.seedDemoData();
      await this.auth.syncDemoState('push');

      this.toast.show(
        'Archive démo réinitialisée',
        'Les films, séries et fiches à identifier ont été restaurés.',
        'ÉDITION DÉMO',
        'success'
      );
    } finally {
      this.isBusy.set(false);
    }
  }

  async exitDemo(): Promise<void> {
    if (this.isBusy() || !this.isDemoActive()) {
      return;
    }

    this.isBusy.set(true);
    try {
      await this.auth.logout({ force: true });
    } finally {
      this.isBusy.set(false);
    }
  }

  async simulateLocalScan(): Promise<void> {
    if (this.isBusy() || this.movieService.isScanning()) {
      return;
    }

    this.isBusy.set(true);
    try {
      if (!this.isDemoActive()) {
        const connected = await this.auth.loginAsDemo();
        if (!connected) {
          return;
        }
      }

      await this.movieService.syncLocalLibrary(DEMO_SCAN_FILENAMES);
      await this.auth.syncDemoState('push');

      this.toast.show(
        'Scan simulé terminé',
        `${DEMO_SCAN_FILENAMES.length} fichiers analysés (dont entrées ambiguës à identifier).`,
        'INDEXATION DÉMO',
        'info'
      );
    } finally {
      this.isBusy.set(false);
    }
  }

  private async seedDemoData(): Promise<void> {
    await this.movieRepo.upsertGenres(DEMO_GENRES);

    const canEnrichFromTmdb = this.tmdbConfig.isConfigured();

    if (canEnrichFromTmdb) {
      await Promise.allSettled([
        firstValueFrom(this.tmdbApi.getGenres().pipe(timeout(TMDB_ENRICH_TIMEOUT_MS))).then(
          (res) => this.movieRepo.upsertGenres(res.genres)
        ),
        firstValueFrom(this.tmdbApi.getTvGenres().pipe(timeout(TMDB_ENRICH_TIMEOUT_MS))).then(
          (res) => this.tvRepo.upsertGenres(res.genres)
        ),
      ]);
    }

    const [enrichedMovies, enrichedTvShows, enrichedUnresolved] = await Promise.all([
      Promise.all(DEMO_MOVIES.map((seed) => this.enrichMovieSeed(seed, canEnrichFromTmdb))),
      Promise.all(DEMO_TV_SHOWS.map((seed) => this.enrichTvSeed(seed, canEnrichFromTmdb))),
      Promise.all(
        DEMO_UNRESOLVED_MOVIES.map((item) => this.enrichUnresolvedSeed(item, canEnrichFromTmdb))
      ),
    ]);

    for (const item of enrichedMovies) {
      await this.movieRepo.upsertMovie(item.movie);
      await this.movieRepo.upsertMetadata({
        tmdbId: item.metadata.tmdbId,
        isOwned: item.metadata.isOwned,
        isWatched: item.metadata.isWatched,
        personalRating: item.metadata.personalRating,
        filePath: item.metadata.filePath,
        addedAt: this.daysAgo(item.metadata.addedDaysAgo),
      });
    }

    for (const item of enrichedTvShows) {
      await this.tvRepo.upsertTvShow(item.tvShow);
      await this.tvRepo.upsertTvMetadata({
        tmdbId: item.metadata.tmdbId,
        isOwned: item.metadata.isOwned,
        status: item.metadata.status,
        watchedEpisodes: item.metadata.watchedEpisodes,
        personalRating: item.metadata.personalRating,
        addedAt: this.daysAgo(item.metadata.addedDaysAgo),
      });
    }

    for (const unresolved of enrichedUnresolved) {
      await this.movieRepo.addUnresolved(unresolved);
    }
  }

  private async enrichMovieSeed(
    seed: DemoMovieSeed,
    canEnrich: boolean
  ): Promise<{ movie: Omit<MovieEntity, 'id'>; metadata: DemoMovieSeed['metadata'] }> {
    if (!canEnrich) {
      return seed;
    }
    try {
      const details = await firstValueFrom(
        this.tmdbApi.getMovieDetails(seed.movie.tmdbId).pipe(timeout(TMDB_ENRICH_TIMEOUT_MS))
      );
      return {
        movie: {
          tmdbId: details.id,
          title: details.title || seed.movie.title,
          poster_path: details.poster_path ?? seed.movie.poster_path,
          release_date: details.release_date || seed.movie.release_date,
          overview: details.overview || seed.movie.overview,
          votes: details.vote_average ?? seed.movie.votes,
          genreIds: details.genres?.length
            ? details.genres.map((g) => g.id)
            : seed.movie.genreIds,
          runtime:
            typeof details.runtime === 'number' && details.runtime > 0
              ? details.runtime
              : seed.movie.runtime,
          originalLanguage: details.original_language || seed.movie.originalLanguage,
        },
        metadata: seed.metadata,
      };
    } catch {
      return seed;
    }
  }

  private async enrichTvSeed(
    seed: DemoTvSeed,
    canEnrich: boolean
  ): Promise<{ tvShow: Omit<TvShowEntity, 'id'>; metadata: DemoTvSeed['metadata'] }> {
    if (!canEnrich) {
      return seed;
    }
    try {
      const details = await firstValueFrom(
        this.tmdbApi.getTvDetails(seed.tvShow.tmdbId).pipe(timeout(TMDB_ENRICH_TIMEOUT_MS))
      );
      return {
        tvShow: {
          tmdbId: details.id,
          name: details.name || seed.tvShow.name,
          poster_path: details.poster_path ?? seed.tvShow.poster_path,
          first_air_date: details.first_air_date || seed.tvShow.first_air_date,
          overview: details.overview || seed.tvShow.overview,
          votes: details.vote_average ?? seed.tvShow.votes,
          genreIds: details.genres?.length
            ? details.genres.map((g) => g.id)
            : seed.tvShow.genreIds,
          numberOfSeasons: details.number_of_seasons ?? seed.tvShow.numberOfSeasons,
          numberOfEpisodes: details.number_of_episodes ?? seed.tvShow.numberOfEpisodes,
        },
        metadata: seed.metadata,
      };
    } catch {
      return seed;
    }
  }

  private async enrichUnresolvedSeed(
    item: Omit<UnresolvedMovieEntity, 'id'>,
    canEnrich: boolean
  ): Promise<Omit<UnresolvedMovieEntity, 'id'>> {
    if (!canEnrich) {
      return item;
    }
    try {
      const res = await firstValueFrom(
        this.tmdbApi.searchMovies(item.title).pipe(timeout(TMDB_ENRICH_TIMEOUT_MS))
      );
      if (res.results?.length) {
        return {
          ...item,
          suggestions: res.results.slice(0, 5),
        };
      }
      return item;
    } catch {
      return item;
    }
  }

  private daysAgo(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
  }
}
